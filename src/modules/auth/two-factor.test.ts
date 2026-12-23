import { describe, expect, it } from "vitest";
import {
  createBackupCodes,
  createTotpSecret,
  decryptSecret,
  encryptSecret,
  hashBackupCode,
  verifyTotp,
} from "./two-factor";
import { generateTwoFactorKey, readTwoFactorKey } from "./two-factor-key";

const key = readTwoFactorKey(generateTwoFactorKey());
const otherKey = readTwoFactorKey(generateTwoFactorKey());
const at = (seconds: number) => new Date(seconds * 1000);

describe("6 haneli kod (spec 0110, AC-2)", () => {
  // RFC 6238, Ek B (SHA-1; 8 haneli örneğin son 6 hanesi).
  const SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  it.each([
    [59, "287082"],
    [1111111109, "081804"],
    [1234567890, "005924"],
    [2000000000, "279037"],
  ])("standardın örneği: %i. saniye", async (seconds, code) => {
    expect(await verifyTotp(SECRET, code, null, at(seconds))).toBe(
      Math.floor(seconds / 30),
    );
  });

  // 1111111109, 37037036. dilimin son saniyesidir (…080–…109).
  it.each([
    ["iki önceki dilimde", 1111111049, false],
    ["bir önceki dilimin başında", 1111111050, true],
    ["bir sonraki dilimin sonunda", 1111111139, true],
    ["iki sonraki dilimde", 1111111140, false],
  ])("%s denenirse: %s", async (_ad, seconds, valid) => {
    const step = await verifyTotp(SECRET, "081804", null, at(seconds));
    expect(step).toBe(valid ? 37037036 : null);
  });

  it("kullanılmış ve daha eski dilimin kodu reddedilir", async () => {
    const check = (lastStep: number) =>
      verifyTotp(SECRET, "081804", lastStep, at(1111111109));
    expect(await check(37037035)).toBe(37037036);
    expect(await check(37037036)).toBeNull();
    expect(await check(37037037)).toBeNull();
  });

  it("aradaki boşluk fark etmez; 6 rakam olmayan girdi hata vermeden reddedilir", async () => {
    const check = (code: string) =>
      verifyTotp(SECRET, code, null, at(1111111109));
    expect(await check(" 081 804 ")).toBe(37037036);
    for (const code of ["", "08180", "0818040", "08180a", "０８１８０４"]) {
      expect(await check(code)).toBeNull();
    }
  });
});

describe("telefon anahtarının saklanması (spec 0110, AC-6, AC-7)", () => {
  it("doğru anahtar ve hesapla açılır; her seferinde farklı yazılır", () => {
    const secret = createTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    const [first, second] = [1, 2].map(() => encryptSecret(secret, "a", key));
    expect(first).not.toBe(second);
    expect(first).not.toContain(secret);
    expect(decryptSecret(first, "a", key)).toBe(secret);
    expect(decryptSecret(second, "a", key)).toBe(secret);
  });

  it("başka ana anahtarla, başka hesapta ya da bozulunca açılmaz", () => {
    const value = encryptSecret(createTotpSecret(), "a", key);
    const broken = Buffer.from(value, "base64url");
    broken[broken.length - 1] ^= 1;
    for (const open of [
      () => decryptSecret(value, "a", otherKey),
      () => decryptSecret(value, "b", key),
      () => decryptSecret(broken.toString("base64url"), "a", key),
      () => decryptSecret("", "a", key),
    ]) {
      expect(open).toThrow("TWO_FACTOR_KEY");
    }
  });
});

describe("yedek kodlar (spec 0110, AC-3, AC-7)", () => {
  it("10 farklı kod, karışan harf yok", () => {
    const codes = createBackupCodes();
    expect(new Set(codes).size).toBe(10);
    for (const code of codes) {
      expect(code).toMatch(/^[2-9A-HJKMNP-TV-Z]{5}-[2-9A-HJKMNP-TV-Z]{5}$/);
    }
  });

  it("özet yazım farkından etkilenmez; hesaba ve ana anahtara bağlıdır", () => {
    const hash = hashBackupCode("ABCDE-23456", "a", key);
    for (const code of ["abcde23456", " abcde 23456 ", "AbCdE-23456"]) {
      expect(hashBackupCode(code, "a", key)).toBe(hash);
    }
    expect(hashBackupCode("ABCDE-23457", "a", key)).not.toBe(hash);
    expect(hashBackupCode("ABCDE-23456", "b", key)).not.toBe(hash);
    expect(hashBackupCode("ABCDE-23456", "a", otherKey)).not.toBe(hash);
  });
});
