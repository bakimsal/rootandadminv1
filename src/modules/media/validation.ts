// Sınır girdi şemaları ve doğrulamaları (docs/security.md, Input and output; spec 0200, AC-6, AC-7, AC-10).
import { z } from "zod";
import { err, ok, type Result } from "./result";

export const MAX_DISPLAY_NAME_LENGTH = 200;
export const MAX_ALT_TEXT_LENGTH = 500;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ASCII kontrol karakterleri, DEL/C1 ve çift yönlü metin (BiDi) gizleme karakterleri.
const UNSAFE_CONTROL_CHARS =
  /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g;

const uuidSchema = z.string().regex(UUID_PATTERN);

const displayNameSchema = z
  .string()
  .min(1, "Dosya adı boş olamaz.")
  .max(
    MAX_DISPLAY_NAME_LENGTH,
    `Dosya adı en fazla ${MAX_DISPLAY_NAME_LENGTH} karakter olabilir.`,
  );

const altTextSchema = z
  .string()
  .max(
    MAX_ALT_TEXT_LENGTH,
    `Alternatif metin en fazla ${MAX_ALT_TEXT_LENGTH} karakter olabilir.`,
  )
  .refine(
    (value) =>
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(value),
    "Alternatif metin geçersiz kontrol karakteri içeriyor.",
  );

export function isValidUuid(value: unknown): value is string {
  return uuidSchema.safeParse(value).success;
}

export function sanitizeDisplayName(rawName: unknown): Result<string> {
  const parsedRaw = z.string().safeParse(rawName);
  if (!parsedRaw.success) {
    return err("VALIDATION", "Dosya adı geçersiz.", {
      displayName: "Dosya adı metin olmalıdır.",
    });
  }

  const withoutControls = parsedRaw.data.replaceAll(UNSAFE_CONTROL_CHARS, "");
  const segments = withoutControls
    .split(/[\\/]+/)
    .map((segment) => segment.trim())
    .filter(
      (segment) => segment.length > 0 && segment !== "." && segment !== "..",
    );
  const candidate = segments.at(-1) ?? "";

  const validated = displayNameSchema.safeParse(candidate);
  if (!validated.success) {
    const message = validated.error.issues[0]?.message ?? "Dosya adı geçersiz.";
    return err("VALIDATION", message, { displayName: message });
  }

  return ok(validated.data);
}

export function validateAltText(rawAltText: unknown = ""): Result<string> {
  const normalized = rawAltText === undefined ? "" : rawAltText;
  const validated = altTextSchema.safeParse(normalized);
  if (!validated.success) {
    const message =
      validated.error.issues[0]?.message ?? "Alternatif metin geçersiz.";
    return err("VALIDATION", message, { altText: message });
  }
  return ok(validated.data);
}

export type MediaBaseUrlOptions = {
  siteUrl?: string;
  requireHttps?: boolean;
};

export function validateMediaBaseUrl(
  rawUrl: unknown,
  options: MediaBaseUrlOptions = {},
): Result<string> {
  const stringCheck = z.string().trim().min(1).safeParse(rawUrl);
  if (!stringCheck.success) {
    return err("VALIDATION", "Medya taban adresi geçersiz.");
  }

  const parsed = URL.parse(stringCheck.data);
  if (
    !parsed ||
    (parsed.protocol !== "https:" && parsed.protocol !== "http:")
  ) {
    return err("VALIDATION", "Medya taban adresi http veya https olmalıdır.");
  }

  if (options.requireHttps && parsed.protocol !== "https:") {
    return err("VALIDATION", "Uzak medya deposu https adresi gerektirir.");
  }

  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    return err(
      "VALIDATION",
      "Medya taban adresi kimlik bilgisi, sorgu veya çapa içeremez.",
    );
  }

  if (options.siteUrl !== undefined) {
    const siteParsed = URL.parse(options.siteUrl.trim());
    if (!siteParsed) {
      return err("VALIDATION", "Site ana adresi geçersiz.");
    }
    if (parsed.hostname.toLowerCase() === siteParsed.hostname.toLowerCase()) {
      return err(
        "VALIDATION",
        "Medya alan adı sitenin ana alan adıyla aynı olamaz.",
      );
    }
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, "");
  return ok(`${parsed.origin}${cleanPath}`);
}
