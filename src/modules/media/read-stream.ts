// Boyut sınırlı bayt/akış okuyucu (spec 0200, R-1, AC-3, SA-3).
// 5 MiB sınırını aşan akışları tamamını belleğe almadan durdurur.
import { err, ok, type Result } from "./result";

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5.242.880 bayt (5 MiB)

export type MediaByteInput =
  Uint8Array | ReadableStream<Uint8Array> | AsyncIterable<Uint8Array>;

const EMPTY_MESSAGE = "Boş dosya yüklenemez.";
const TOO_LARGE_MESSAGE = "Dosya boyutu en fazla 5 MB olabilir.";
const READ_ERROR_MESSAGE = "Dosya verisi okunamadı.";

function isReadableStream(
  input: MediaByteInput,
): input is ReadableStream<Uint8Array> {
  return (
    typeof input === "object" &&
    input !== null &&
    "getReader" in input &&
    typeof input.getReader === "function"
  );
}

function mergeChunks(chunks: Uint8Array[], totalLength: number): Uint8Array {
  if (chunks.length === 1) return chunks[0];
  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

export async function readBoundedBytes(
  input: MediaByteInput,
  maxBytes: number = MAX_MEDIA_BYTES,
): Promise<Result<Uint8Array>> {
  if (!Number.isInteger(maxBytes) || maxBytes < 1) {
    return err("VALIDATION", READ_ERROR_MESSAGE);
  }

  if (input instanceof Uint8Array) {
    if (input.byteLength === 0) return err("VALIDATION", EMPTY_MESSAGE);
    if (input.byteLength > maxBytes) {
      return err("VALIDATION", TOO_LARGE_MESSAGE);
    }
    return ok(input);
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    if (isReadableStream(input)) {
      const reader = input.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!(value instanceof Uint8Array)) {
            await reader.cancel().catch(() => undefined);
            return err("VALIDATION", READ_ERROR_MESSAGE);
          }
          if (value.byteLength === 0) continue;
          if (total + value.byteLength > maxBytes) {
            await reader.cancel().catch(() => undefined);
            return err("VALIDATION", TOO_LARGE_MESSAGE);
          }
          chunks.push(value);
          total += value.byteLength;
        }
      } finally {
        reader.releaseLock();
      }
    } else {
      for await (const chunk of input) {
        if (!(chunk instanceof Uint8Array)) {
          return err("VALIDATION", READ_ERROR_MESSAGE);
        }
        if (chunk.byteLength === 0) continue;
        if (total + chunk.byteLength > maxBytes) {
          return err("VALIDATION", TOO_LARGE_MESSAGE);
        }
        chunks.push(chunk);
        total += chunk.byteLength;
      }
    }
  } catch {
    return err("VALIDATION", READ_ERROR_MESSAGE);
  }

  if (total === 0) return err("VALIDATION", EMPTY_MESSAGE);
  return ok(mergeChunks(chunks, total));
}
