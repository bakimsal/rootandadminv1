// Medya modülü iş kuralları ve servis katmanı
// (spec 0200, R-1…R-8, D-1…D-9, AC-1…AC-10, BR-7, BR-8, BR-12, SA-3).
import { MediaType, type MediaAsset, type PrismaClient } from "../db";
import type { Medya } from "./index";
import { processRasterImage } from "./process-raster";
import { readBoundedBytes, type MediaByteInput } from "./read-stream";
import { err, ok, type Result } from "./result";
import { sanitizeSvg } from "./sanitize-svg";
import { detectMediaType, type DetectedMediaType } from "./sniff-type";
import { generateStorageKey, type MediaStorage } from "./storage";
import {
  isValidUuid,
  sanitizeDisplayName,
  validateAltText,
} from "./validation";

const UNSUPPORTED_TYPE_MESSAGE =
  "Yalnız PNG, JPG, WEBP ve SVG dosyaları yüklenebilir.";
const MEDIA_NOT_FOUND_MESSAGE = "Medya kaydı bulunamadı.";
const PERSIST_FAILED_MESSAGE = "Medya kaydı tamamlanamadı.";
const DELETE_RECORD_FAILED_MESSAGE = "Medya kaydı silinemedi.";

export type MediaServiceDeps = {
  db: PrismaClient;
  storage: MediaStorage;
  now?: () => Date;
  generateId?: () => string;
};

export type UploadMediaInput = {
  file: MediaByteInput;
  fileName: string;
  altText?: string;
};

export type MediaDetail = {
  id: string;
  storageKey: string;
  displayName: string;
  altText: string;
  url: string;
  mediaType: DetectedMediaType;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
};

function toMediaDetail(
  row: MediaAsset,
  url: string,
  usageCount: number,
): MediaDetail {
  return {
    id: row.id,
    storageKey: row.storageKey,
    displayName: row.displayName,
    altText: row.altText,
    url,
    mediaType: row.mediaType,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    width: row.width,
    height: row.height,
    usageCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toContractMedia(
  row: Pick<
    MediaAsset,
    "id" | "displayName" | "altText" | "width" | "height" | "mimeType"
  >,
  url: string,
): Medya {
  return {
    id: row.id,
    ad: row.displayName,
    url,
    altMetin: row.altText,
    genislik: row.width,
    yukseklik: row.height,
    tur: row.mimeType,
  };
}

export async function uploadMedia(
  deps: MediaServiceDeps,
  input: UploadMediaInput,
): Promise<Result<MediaDetail>> {
  const displayNameResult = sanitizeDisplayName(input.fileName);
  if (!displayNameResult.ok) return displayNameResult;

  const altTextResult = validateAltText(input.altText);
  if (!altTextResult.ok) return altTextResult;

  const bytesResult = await readBoundedBytes(input.file);
  if (!bytesResult.ok) return bytesResult;

  const detectedType = detectMediaType(bytesResult.value);
  if (detectedType === null) {
    return err("VALIDATION", UNSUPPORTED_TYPE_MESSAGE);
  }

  const processedResult =
    detectedType === "SVG"
      ? sanitizeSvg(bytesResult.value)
      : await processRasterImage(bytesResult.value, detectedType);
  if (!processedResult.ok) return processedResult;

  const processed = processedResult.value;
  const storageKey = generateStorageKey(processed.mediaType, deps.generateId);

  const putResult = await deps.storage.put({
    key: storageKey,
    bytes: processed.bytes,
    mimeType: processed.mimeType,
  });
  if (!putResult.ok) return putResult;

  const timestamp = deps.now ? deps.now() : new Date();
  try {
    const created = await deps.db.mediaAsset.create({
      data: {
        storageKey,
        displayName: displayNameResult.value,
        altText: altTextResult.value,
        mediaType: MediaType[processed.mediaType],
        mimeType: processed.mimeType,
        sizeBytes: processed.bytes.byteLength,
        width: processed.width,
        height: processed.height,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    });
    return ok(toMediaDetail(created, putResult.value.url, 0));
  } catch {
    // Kayıt tamamlanamazsa depoya yazılmış yetim dosya geri silinir (D-7, AC-9).
    await deps.storage.delete(storageKey).catch(() => undefined);
    return err("STORAGE_ERROR", PERSIST_FAILED_MESSAGE);
  }
}

export async function listMedia(
  deps: MediaServiceDeps,
): Promise<MediaDetail[]> {
  const rows = await deps.db.mediaAsset.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: {
      _count: {
        select: { usages: true },
      },
    },
  });

  const items: MediaDetail[] = [];
  for (const row of rows) {
    const urlResult = deps.storage.urlFor(row.storageKey);
    if (!urlResult.ok) continue;
    items.push(toMediaDetail(row, urlResult.value, row._count.usages));
  }
  return items;
}

export async function getMediaDetail(
  deps: MediaServiceDeps,
  id: string,
): Promise<MediaDetail | null> {
  if (!isValidUuid(id)) {
    return null;
  }

  const row = await deps.db.mediaAsset.findUnique({
    where: { id },
    include: {
      _count: {
        select: { usages: true },
      },
    },
  });
  if (!row) return null;

  const urlResult = deps.storage.urlFor(row.storageKey);
  if (!urlResult.ok) return null;

  return toMediaDetail(row, urlResult.value, row._count.usages);
}

export async function getMediaById(
  deps: MediaServiceDeps,
  id: string,
): Promise<Medya | null> {
  if (!isValidUuid(id)) {
    return null;
  }

  const row = await deps.db.mediaAsset.findUnique({
    where: { id },
  });
  if (!row) return null;

  const urlResult = deps.storage.urlFor(row.storageKey);
  if (!urlResult.ok) return null;

  return toContractMedia(row, urlResult.value);
}

export async function updateMediaAltText(
  deps: MediaServiceDeps,
  id: string,
  altText: string,
): Promise<Result<MediaDetail>> {
  const altResult = validateAltText(altText);
  if (!altResult.ok) return altResult;

  if (!isValidUuid(id)) {
    return err("NOT_FOUND", MEDIA_NOT_FOUND_MESSAGE);
  }

  const existing = await deps.db.mediaAsset.findUnique({
    where: { id },
  });
  if (!existing) {
    return err("NOT_FOUND", MEDIA_NOT_FOUND_MESSAGE);
  }

  try {
    const updated = await deps.db.mediaAsset.update({
      where: { id },
      data: {
        altText: altResult.value,
        ...(deps.now ? { updatedAt: deps.now() } : {}),
      },
      include: {
        _count: {
          select: { usages: true },
        },
      },
    });
    const urlResult = deps.storage.urlFor(updated.storageKey);
    if (!urlResult.ok) return urlResult;

    return ok(toMediaDetail(updated, urlResult.value, updated._count.usages));
  } catch {
    return err("NOT_FOUND", MEDIA_NOT_FOUND_MESSAGE);
  }
}

export async function deleteMedia(
  deps: MediaServiceDeps,
  id: string,
): Promise<Result<{ deletedId: string; previousUsageCount: number }>> {
  if (!isValidUuid(id)) {
    return err("NOT_FOUND", MEDIA_NOT_FOUND_MESSAGE);
  }

  const existing = await deps.db.mediaAsset.findUnique({
    where: { id },
    include: {
      _count: {
        select: { usages: true },
      },
    },
  });
  if (!existing) {
    return err("NOT_FOUND", MEDIA_NOT_FOUND_MESSAGE);
  }

  const storageDelete = await deps.storage.delete(existing.storageKey);
  if (!storageDelete.ok) {
    return storageDelete;
  }

  try {
    await deps.db.mediaAsset.delete({
      where: { id },
    });
    return ok({
      deletedId: existing.id,
      previousUsageCount: existing._count.usages,
    });
  } catch {
    return err("STORAGE_ERROR", DELETE_RECORD_FAILED_MESSAGE);
  }
}

export async function replaceContentMediaUsages(
  deps: Pick<MediaServiceDeps, "db" | "now">,
  contentId: string,
  mediaIds: string[],
): Promise<void> {
  if (!isValidUuid(contentId)) {
    return;
  }

  const uniqueCandidateIds = [
    ...new Set(mediaIds.filter((mediaId) => isValidUuid(mediaId))),
  ];

  await deps.db.$transaction(async (tx) => {
    if (uniqueCandidateIds.length === 0) {
      await tx.mediaUsage.deleteMany({ where: { contentId } });
      return;
    }

    const existingAssets = await tx.mediaAsset.findMany({
      where: { id: { in: uniqueCandidateIds } },
      select: { id: true },
    });
    const validMediaIds = existingAssets.map((asset) => asset.id);

    if (validMediaIds.length === 0) {
      await tx.mediaUsage.deleteMany({ where: { contentId } });
      return;
    }

    await tx.mediaUsage.deleteMany({
      where: {
        contentId,
        mediaId: { notIn: validMediaIds },
      },
    });

    const createdAt = deps.now ? deps.now() : new Date();
    await tx.mediaUsage.createMany({
      data: validMediaIds.map((mediaId) => ({
        mediaId,
        contentId,
        createdAt,
      })),
      skipDuplicates: true,
    });
  });
}

export async function clearContentMediaUsages(
  deps: Pick<MediaServiceDeps, "db">,
  contentId: string,
): Promise<void> {
  if (!isValidUuid(contentId)) {
    return;
  }

  await deps.db.mediaUsage.deleteMany({
    where: { contentId },
  });
}
