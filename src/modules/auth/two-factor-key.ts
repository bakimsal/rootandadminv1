// İki adımlı doğrulamanın ana anahtarı (spec 0110, R-9, R-10). Ortam değişkeni: TWO_FACTOR_KEY.
import { hkdfSync, randomBytes } from "node:crypto";

const KEY_BYTES = 32;
const FORMAT = /^[A-Za-z0-9_-]{43}$/;

// Aynı anahtar iki işte kullanılmasın diye ayrı türetilir.
export type TwoFactorKey = { encryption: Buffer; backupCodes: Buffer };

export function generateTwoFactorKey(): string {
  return randomBytes(KEY_BYTES).toString("base64url");
}

// Hata metni değeri içermez.
export function readTwoFactorKey(value: string | undefined): TwoFactorKey {
  if (!value || !FORMAT.test(value)) {
    throw new Error(
      "TWO_FACTOR_KEY tanımlı değil ya da geçersiz; `npx tsx scripts/hesap-olustur.ts anahtar-uret` ile üret.",
    );
  }
  const master = Buffer.from(value, "base64url");
  const derive = (purpose: string) =>
    Buffer.from(hkdfSync("sha256", master, "", purpose, KEY_BYTES));
  return {
    encryption: derive("rootandadmin/totp-secret"),
    backupCodes: derive("rootandadmin/backup-code"),
  };
}
