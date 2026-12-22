// Medya modülü sonuç tipi (docs/conventions.md, Error handling).
// Beklenen hatalar fırlatılmaz; Türkçe, iç ayrıntı sızdırmayan mesajlarla döndürülür.

export type MediaErrorCode = "VALIDATION" | "NOT_FOUND" | "STORAGE_ERROR";

export type MediaError = {
  code: MediaErrorCode;
  message: string;
  fields?: Record<string, string>;
};

export type Result<T> =
  { ok: true; value: T } | { ok: false; error: MediaError };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function err(
  code: MediaErrorCode,
  message: string,
  fields?: Record<string, string>,
): Result<never> {
  return {
    ok: false,
    error: fields ? { code, message, fields } : { code, message },
  };
}
