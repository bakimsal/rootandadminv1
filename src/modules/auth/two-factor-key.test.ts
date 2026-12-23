import { inspect } from "node:util";
import { describe, expect, it } from "vitest";
import { generateTwoFactorKey, readTwoFactorKey } from "./two-factor-key";

describe("ana anahtar (spec 0110, AC-6, AC-11)", () => {
  it("üretilen anahtarlar farklı ve geçerlidir; iki ayrı alt anahtar verir", () => {
    const [first, second] = [generateTwoFactorKey(), generateTwoFactorKey()];
    expect(first).not.toBe(second);
    const key = readTwoFactorKey(first);
    expect(key.encryption).toHaveLength(32);
    expect(key.backupCodes).toHaveLength(32);
    expect(key.encryption.equals(key.backupCodes)).toBe(false);
    expect(key).toEqual(readTwoFactorKey(first));
    expect(key).not.toEqual(readTwoFactorKey(second));
  });

  it.each([
    undefined,
    "",
    "kisa",
    "a".repeat(42),
    "a".repeat(44),
    "ş".repeat(43),
  ])("geçersiz anahtar değeri göstermeden reddedilir: %j", (value) => {
    let error: unknown;
    try {
      readTwoFactorKey(value);
    } catch (reason) {
      error = reason;
    }
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain("TWO_FACTOR_KEY");
    if (value) expect(inspect(error)).not.toContain(value);
  });
});
