// Yerel klasör ve Cloudflare R2 (S3 API) medya depo bağdaştırıcıları
// (spec 0200, R-4, D-4, D-8, AC-6, AC-9, AC-10, SA-3).
import { randomBytes } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { z } from "zod";
import { err, ok, type Result } from "./result";
import { MEDIA_EXTENSION_BY_TYPE, type DetectedMediaType } from "./sniff-type";
import { validateMediaBaseUrl } from "./validation";

const STORAGE_KEY_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,127}$/;
const STORAGE_KEY_PATTERN = /^[a-z0-9][a-z0-9-]{0,127}\.(png|jpg|webp|svg)$/;

const INVALID_KEY_MESSAGE = "Geçersiz medya depo anahtarı.";
const SAVE_FAILED_MESSAGE = "Medya dosyası depoya kaydedilemedi.";
const DELETE_FAILED_MESSAGE = "Medya dosyası depodan silinemedi.";

export type MediaStoragePutInput = {
  key: string;
  bytes: Uint8Array;
  mimeType: string;
};

export type MediaStorage = {
  put(input: MediaStoragePutInput): Promise<Result<{ url: string }>>;
  delete(key: string): Promise<Result<void>>;
  urlFor(key: string): Result<string>;
};

export function isValidStorageKey(key: string): boolean {
  return STORAGE_KEY_PATTERN.test(key);
}

// Depo anahtarı yalnız doğrulanan medya türünden uzantı alır; özgün dosya adı buraya hiç girmez (AC-6).
export function generateStorageKey(
  mediaType: DetectedMediaType,
  generateRandomId: () => string = () => randomBytes(16).toString("hex"),
): string {
  const rawId = generateRandomId().trim().toLowerCase();
  const safeId = STORAGE_KEY_ID_PATTERN.test(rawId)
    ? rawId
    : randomBytes(16).toString("hex");
  return `${safeId}.${MEDIA_EXTENSION_BY_TYPE[mediaType]}`;
}

function buildPublicUrl(baseUrl: string, key: string): Result<string> {
  if (!isValidStorageKey(key)) {
    return err("VALIDATION", INVALID_KEY_MESSAGE);
  }
  return ok(`${baseUrl}/${encodeURIComponent(key)}`);
}

export type LocalMediaStorageConfig = {
  rootDir: string;
  publicBaseUrl: string;
  siteUrl?: string;
};

function resolveContainedPath(rootDir: string, key: string): string | null {
  const resolvedRoot = path.resolve(rootDir);
  const target = path.resolve(resolvedRoot, key);
  const relative = path.relative(resolvedRoot, target);
  if (
    relative.length === 0 ||
    relative.startsWith("..") ||
    path.isAbsolute(relative) ||
    path.dirname(target) !== resolvedRoot
  ) {
    return null;
  }
  if (!isValidStorageKey(key)) {
    return null;
  }
  return target;
}

export function createLocalMediaStorage(
  config: LocalMediaStorageConfig,
): Result<MediaStorage> {
  const rootCheck = z.string().trim().min(1).safeParse(config.rootDir);
  if (!rootCheck.success) {
    return err("VALIDATION", "Yerel medya klasörü belirtilmelidir.");
  }

  const baseResult = validateMediaBaseUrl(config.publicBaseUrl, {
    siteUrl: config.siteUrl,
  });
  if (!baseResult.ok) return baseResult;

  const resolvedRoot = path.resolve(rootCheck.data);
  const baseUrl = baseResult.value;

  return ok({
    urlFor(key: string): Result<string> {
      if (resolveContainedPath(resolvedRoot, key) === null) {
        return err("VALIDATION", INVALID_KEY_MESSAGE);
      }
      return buildPublicUrl(baseUrl, key);
    },

    async put({
      key,
      bytes,
    }: MediaStoragePutInput): Promise<Result<{ url: string }>> {
      const target = resolveContainedPath(resolvedRoot, key);
      if (target === null) {
        return err("VALIDATION", INVALID_KEY_MESSAGE);
      }
      if (bytes.byteLength === 0) {
        return err("VALIDATION", "Boş dosya depoya yazılamaz.");
      }

      const urlResult = buildPublicUrl(baseUrl, key);
      if (!urlResult.ok) return urlResult;

      try {
        await mkdir(resolvedRoot, { recursive: true });
        await writeFile(target, bytes, { mode: 0o644 });
        return ok({ url: urlResult.value });
      } catch {
        return err("STORAGE_ERROR", SAVE_FAILED_MESSAGE);
      }
    },

    async delete(key: string): Promise<Result<void>> {
      const target = resolveContainedPath(resolvedRoot, key);
      if (target === null) {
        return err("VALIDATION", INVALID_KEY_MESSAGE);
      }

      try {
        await rm(target, { force: true });
        return ok(undefined);
      } catch {
        return err("STORAGE_ERROR", DELETE_FAILED_MESSAGE);
      }
    },
  });
}

export type S3ClientLike = {
  send(command: PutObjectCommand | DeleteObjectCommand): Promise<unknown>;
};

export type R2CredentialsConfig = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export type R2MediaStorageConfig = {
  bucket: string;
  publicBaseUrl: string;
  siteUrl: string;
  client?: S3ClientLike;
  credentials?: R2CredentialsConfig;
};

const nonEmptyString = z.string().trim().min(1);

export function createR2MediaStorage(
  config: R2MediaStorageConfig,
): Result<MediaStorage> {
  const bucketCheck = nonEmptyString.safeParse(config.bucket);
  if (!bucketCheck.success) {
    return err("VALIDATION", "Uzak medya kova adı belirtilmelidir.");
  }

  const siteCheck = nonEmptyString.safeParse(config.siteUrl);
  if (!siteCheck.success) {
    return err(
      "VALIDATION",
      "Uzak medya deposu doğrulaması için site ana adresi zorunludur.",
    );
  }

  const baseResult = validateMediaBaseUrl(config.publicBaseUrl, {
    siteUrl: siteCheck.data,
    requireHttps: true,
  });
  if (!baseResult.ok) return baseResult;

  let s3: S3ClientLike;
  if (config.client) {
    s3 = config.client;
  } else if (config.credentials) {
    const accountCheck = nonEmptyString.safeParse(config.credentials.accountId);
    const keyCheck = nonEmptyString.safeParse(config.credentials.accessKeyId);
    const secretCheck = nonEmptyString.safeParse(
      config.credentials.secretAccessKey,
    );
    if (
      !accountCheck.success ||
      !keyCheck.success ||
      !secretCheck.success ||
      !/^[a-zA-Z0-9-]+$/.test(accountCheck.data)
    ) {
      return err(
        "VALIDATION",
        "Uzak medya deposu kimlik bilgileri eksik veya geçersiz.",
      );
    }

    s3 = new S3Client({
      region: "auto",
      endpoint: `https://${accountCheck.data}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: keyCheck.data,
        secretAccessKey: secretCheck.data,
      },
    });
  } else {
    return err("VALIDATION", "Uzak medya deposu istemcisi yapılandırılmamış.");
  }

  const bucket = bucketCheck.data;
  const baseUrl = baseResult.value;

  return ok({
    urlFor(key: string): Result<string> {
      return buildPublicUrl(baseUrl, key);
    },

    async put({
      key,
      bytes,
      mimeType,
    }: MediaStoragePutInput): Promise<Result<{ url: string }>> {
      const urlResult = buildPublicUrl(baseUrl, key);
      if (!urlResult.ok) return urlResult;
      if (bytes.byteLength === 0) {
        return err("VALIDATION", "Boş dosya depoya yazılamaz.");
      }

      try {
        await s3.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: bytes,
            ContentType: mimeType,
            CacheControl: "public, max-age=31536000, immutable",
          }),
        );
        return ok({ url: urlResult.value });
      } catch {
        return err("STORAGE_ERROR", SAVE_FAILED_MESSAGE);
      }
    },

    async delete(key: string): Promise<Result<void>> {
      if (!isValidStorageKey(key)) {
        return err("VALIDATION", INVALID_KEY_MESSAGE);
      }

      try {
        await s3.send(
          new DeleteObjectCommand({
            Bucket: bucket,
            Key: key,
          }),
        );
        return ok(undefined);
      } catch {
        return err("STORAGE_ERROR", DELETE_FAILED_MESSAGE);
      }
    },
  });
}

export function createMediaStorageFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): Result<MediaStorage> {
  const rawDriver = (env.MEDIA_STORAGE ?? "").trim().toLowerCase();
  const onVercel = Boolean(env.VERCEL?.trim() || env.VERCEL_ENV?.trim());
  if (rawDriver.length === 0 && onVercel) {
    return err(
      "VALIDATION",
      "Canlı ortamda medya depo türü (MEDIA_STORAGE) belirtilmelidir.",
    );
  }

  const driver = rawDriver || "local";

  if (driver === "r2") {
    return createR2MediaStorage({
      bucket: env.R2_BUCKET_NAME ?? "",
      publicBaseUrl: env.MEDIA_PUBLIC_BASE_URL ?? "",
      siteUrl: env.SITE_URL ?? "",
      credentials: {
        accountId: env.R2_ACCOUNT_ID ?? "",
        accessKeyId: env.R2_ACCESS_KEY_ID ?? "",
        secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? "",
      },
    });
  }

  if (driver === "local") {
    return createLocalMediaStorage({
      rootDir: env.MEDIA_LOCAL_DIR ?? ".storage/media",
      publicBaseUrl: env.MEDIA_PUBLIC_BASE_URL ?? "http://localhost:3001/medya",
      siteUrl: env.SITE_URL || undefined,
    });
  }

  return err("VALIDATION", "Bilinmeyen medya depo türü.");
}
