// 6 haneli kod, telefon anahtarının şifrelenmesi ve yedek kodlar (spec 0110; docs/security.md).
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomInt,
} from "node:crypto";
import { generateSecret, verify } from "otplib";
import type { TwoFactorKey } from "./two-factor-key";

const STEP_SECONDS = 30;
const TOTP_CODE = /^[0-9]{6}$/;
const IV_BYTES = 12;
const TAG_BYTES = 16;

const BACKUP_CODE_COUNT = 10;
const BACKUP_CODE_LENGTH = 10;
// Birbirine benzeyenler yok: 0/O, 1/I/L, U/V.
const BACKUP_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export const createTotpSecret = (): string => generateSecret();

// Hesabın kimliği de doğrulanır: başka hesabın satırına kopyalanan değer açılmaz.
export function encryptSecret(
  secret: string,
  userId: string,
  key: TwoFactorKey,
): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key.encryption, iv);
  cipher.setAAD(Buffer.from(userId));
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString(
    "base64url",
  );
}

// Ana anahtar yanlışsa fırlatır; ikinci adım atlanmaz (R-10).
export function decryptSecret(
  value: string,
  userId: string,
  key: TwoFactorKey,
): string {
  const data = Buffer.from(value, "base64url");
  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key.encryption,
      data.subarray(0, IV_BYTES),
      { authTagLength: TAG_BYTES },
    );
    decipher.setAAD(Buffer.from(userId));
    decipher.setAuthTag(data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    return Buffer.concat([
      decipher.update(data.subarray(IV_BYTES + TAG_BYTES)),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new Error(
      "Telefon anahtarı açılamadı: TWO_FACTOR_KEY bu veritabanının anahtarı değil.",
    );
  }
}

// Kodun ait olduğu 30 saniyelik dilimi döndürür; kod yanlışsa ya da dilim daha önce kullanıldıysa `null`.
// Bir önceki ve bir sonraki dilim de geçerlidir (D-6).
export async function verifyTotp(
  secret: string,
  code: string,
  lastStep: number | null,
  now: Date,
): Promise<number | null> {
  const token = code.replace(/\s/g, "");
  if (!TOTP_CODE.test(token)) return null;
  const result = await verify({
    secret,
    token,
    epoch: Math.floor(now.getTime() / 1000),
    epochTolerance: STEP_SECONDS,
  });
  if (!result.valid || !("timeStep" in result)) return null;
  return lastStep !== null && result.timeStep <= lastStep
    ? null
    : result.timeStep;
}

export function createBackupCodes(): string[] {
  const codes = new Set<string>();
  while (codes.size < BACKUP_CODE_COUNT) {
    const code = Array.from(
      { length: BACKUP_CODE_LENGTH },
      () => BACKUP_ALPHABET[randomInt(BACKUP_ALPHABET.length)],
    ).join("");
    codes.add(`${code.slice(0, 5)}-${code.slice(5)}`);
  }
  return [...codes];
}

// Ana anahtara bağlı özet: yalnız veritabanını ele geçiren, kodları deneyerek bulamaz.
export function hashBackupCode(
  code: string,
  userId: string,
  key: TwoFactorKey,
): string {
  const normalized = code.toUpperCase().replace(/[\s-]/g, "");
  return createHmac("sha256", key.backupCodes)
    .update(`${userId}:${normalized}`)
    .digest("hex");
}
