// media modülünün genel girişi (Şerit B, docs/ekip-plani.md K-7; spec 0200).
import { getPrisma } from "../db";
import { MAX_MEDIA_BYTES, type MediaByteInput } from "./read-stream";
import {
  err,
  ok,
  type MediaError,
  type MediaErrorCode,
  type Result,
} from "./result";
import {
  clearContentMediaUsages,
  deleteMedia,
  getMediaById,
  getMediaDetail,
  listMedia,
  replaceContentMediaUsages,
  updateMediaAltText,
  uploadMedia,
  type MediaDetail,
  type MediaServiceDeps,
  type UploadMediaInput,
} from "./service";
import type { DetectedMediaType } from "./sniff-type";
import {
  createLocalMediaStorage,
  createMediaStorageFromEnv,
  createR2MediaStorage,
  type LocalMediaStorageConfig,
  type MediaStorage,
  type R2MediaStorageConfig,
} from "./storage";
import {
  MAX_ALT_TEXT_LENGTH,
  MAX_DISPLAY_NAME_LENGTH,
  isValidUuid,
} from "./validation";

export type Medya = {
  id: string;
  ad: string;
  url: string;
  altMetin: string;
  genislik: number;
  yukseklik: number;
  tur: string;
};

export function getDefaultMediaServiceDeps(): Result<MediaServiceDeps> {
  const storageResult = createMediaStorageFromEnv();
  if (!storageResult.ok) return storageResult;
  try {
    return ok({
      db: getPrisma(),
      storage: storageResult.value,
    });
  } catch {
    return err("STORAGE_ERROR", "Medya veritabanı bağlantısı kurulamadı.");
  }
}

export const medyaGetir: (id: string) => Promise<Medya | null> = async (
  id: string,
) => {
  if (!isValidUuid(id)) {
    return null;
  }
  const storageResult = createMediaStorageFromEnv();
  if (!storageResult.ok) {
    throw new Error(storageResult.error.message);
  }
  return getMediaById({ db: getPrisma(), storage: storageResult.value }, id);
};

// İçerik kaydedilince o içeriğin kullandığı medyaların tam listesiyle çağrılır (BR-7).
export const kullanimlariGuncelle: (
  icerikId: string,
  medyaIdleri: string[],
) => Promise<void> = async (icerikId: string, medyaIdleri: string[]) => {
  if (!isValidUuid(icerikId)) {
    return;
  }
  await replaceContentMediaUsages({ db: getPrisma() }, icerikId, medyaIdleri);
};

export const icerikSilindi: (icerikId: string) => Promise<void> = async (
  icerikId: string,
) => {
  if (!isValidUuid(icerikId)) {
    return;
  }
  await clearContentMediaUsages({ db: getPrisma() }, icerikId);
};

export {
  MAX_ALT_TEXT_LENGTH,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_MEDIA_BYTES,
  clearContentMediaUsages,
  createLocalMediaStorage,
  createMediaStorageFromEnv,
  createR2MediaStorage,
  deleteMedia,
  getMediaById,
  getMediaDetail,
  listMedia,
  replaceContentMediaUsages,
  updateMediaAltText,
  uploadMedia,
  type DetectedMediaType,
  type LocalMediaStorageConfig,
  type MediaByteInput,
  type MediaDetail,
  type MediaError,
  type MediaErrorCode,
  type MediaServiceDeps,
  type MediaStorage,
  type R2MediaStorageConfig,
  type Result,
  type UploadMediaInput,
};
