import { describe, expect, it } from "vitest";
import { findVisibleBlogPost, isValidSlug } from "./visibility";

// Çağrılırsa testi düşüren sahte veritabanı: geçersiz slug'da sorgu gitmemeli.
const dbThatMustNotBeQueried = {
  post: {
    findFirst: () => {
      throw new Error("veritabanına sorgu gönderilmemeliydi");
    },
  },
} as unknown as Parameters<typeof findVisibleBlogPost>[0];

describe("slug doğrulama (spec 0003)", () => {
  it.each(["ornek-yazi", "a", "sql-injection-2026", "a".repeat(200)])(
    "geçerli slug kabul edilir: %s",
    (slug) => {
      expect(isValidSlug(slug)).toBe(true);
    },
  );

  it.each([
    "",
    "Buyuk-Harf",
    "bosluk var",
    "alt_cizgi",
    "türkçe-harf",
    "-bastaki-tire",
    "sondaki-tire-",
    "cift--tire",
    "a".repeat(201),
  ])("geçersiz slug reddedilir: %s", (slug) => {
    expect(isValidSlug(slug)).toBe(false);
  });

  it("geçersiz slug sorgu göndermeden null döner", async () => {
    await expect(
      findVisibleBlogPost(dbThatMustNotBeQueried, "Gecersiz Slug", new Date()),
    ).resolves.toBeNull();
  });
});
