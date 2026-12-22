import argon2 from "argon2";
import { describe, expect, it } from "vitest";
import {
  DUMMY_HASH,
  emailSchema,
  hashPassword,
  passwordSchema,
  verifyPassword,
} from "./password";

describe("şifre ve e-posta kuralları (spec 0102, D-8)", () => {
  it("e-posta kırpılır ve küçük harfe çevrilir", () => {
    expect(emailSchema.parse("  Yazar@Example.COM ")).toBe("yazar@example.com");
  });

  it.each(["", "yazar", "yazar@", "a b@example.com", "a\0@example.com"])(
    "geçersiz e-posta reddedilir: %j",
    (email) => {
      expect(emailSchema.safeParse(email).success).toBe(false);
    },
  );

  it.each([
    [11, false],
    [12, true],
    [128, true],
    [129, false],
  ])("%i karakterlik şifre: %s", (length, valid) => {
    expect(passwordSchema.safeParse("ş".repeat(length)).success).toBe(valid);
  });

  it("şifre kırpılmaz; boşluk da karakterdir", () => {
    expect(passwordSchema.parse("  bir iki üç ")).toBe("  bir iki üç ");
  });

  it("Türkçe harfin iki kodlaması aynı şifredir", async () => {
    const password = "şifre çok gizli";
    const hash = await hashPassword(passwordSchema.parse(password));
    expect(password.normalize("NFD")).not.toBe(password);
    expect(await verifyPassword(hash, password.normalize("NFD"))).toBe(true);
    expect(await verifyPassword(hash, `${password} `)).toBe(false);
  });

  it("hesap yokken aynı ayarlarla denetlenir ve her zaman reddedilir (AC-2)", async () => {
    const settings = (hash: string) => hash.split("$").slice(1, 4);
    expect(settings(DUMMY_HASH)).toEqual(
      settings(await hashPassword("bir şifre daha")),
    );
    expect(settings(DUMMY_HASH)[0]).toBe("argon2id");
    expect(argon2.needsRehash(DUMMY_HASH)).toBe(false);
    expect(await verifyPassword(undefined, "bir şifre daha")).toBe(false);
  });
});
