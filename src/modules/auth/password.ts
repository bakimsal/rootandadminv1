// Şifre ve e-posta kuralları (spec 0102, D-8). Şifre argon2id ile özetlenir (docs/security.md).
import argon2 from "argon2";
import { z } from "zod";

const MIN_LENGTH = 12;
const MAX_LENGTH = 128;

// Hesap yokken de aynı iş yapılsın diye denetlenen, kimsenin bilmediği rastgele bir şifrenin özeti (AC-2).
// Ayarları hashPassword'ünkiyle aynı olmalı; password.test.ts karşılaştırır.
export const DUMMY_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$0W475J8BjGq7hfIIksrCrw$VXvchIz+2gmwBmUBUd6slKvQSPkPob0OgIDedlLdgWM";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email());

// Aynı harf klavyeye göre tek ya da iki kod noktasıyla gelebilir (ş = s + çengel); NFC ikisini eşitler.
export const passwordSchema = z
  .string()
  .transform((value) => value.normalize("NFC"))
  .refine((value) => {
    const { length } = [...value];
    return length >= MIN_LENGTH && length <= MAX_LENGTH;
  });

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password);
}

// `hash` yoksa (hesap yok) sabit özetle aynı süreyi harcar ve her zaman reddeder.
export async function verifyPassword(
  hash: string | undefined,
  password: string,
): Promise<boolean> {
  // Kurala uymayan şifre hiçbir hesabın şifresi olamaz; uzun metin özetlenmesin.
  const parsed = passwordSchema.safeParse(password);
  const matches = await argon2.verify(
    hash ?? DUMMY_HASH,
    parsed.success ? parsed.data : "",
  );
  return matches && hash !== undefined && parsed.success;
}
