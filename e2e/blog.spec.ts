import { expect, test, type Page } from "@playwright/test";
import { createPrismaClient, PostStatus, PostType } from "../src/modules/db";

// Testler geçici veritabanına yazar; adresi `npm run test:e2e` (test/e2e/run.ts) verir (B-26, spec 0005 AC-9).
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "Uçtan uca testler `npm run test:e2e` ile çalıştırılmalı: DATABASE_URL tanımlı değil (geçici test veritabanını o komut kurar).",
  );
}

async function notFoundView(page: Page, path: string) {
  const response = await page.goto(path);
  return {
    status: response?.status(),
    title: await page.title(),
    h1: await page.locator("h1").allTextContents(),
    text: await page.locator("body").innerText(),
    html: await page.content(),
  };
}

test.describe("blog yazısı sayfası (spec 0003)", () => {
  test("yayımlanmış yazı başlık ve tarihle görünür", async ({ page }) => {
    const response = await page.goto("/blog/e2e-yayinda");

    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("E2E yayımlanmış yazı");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText("E2E yayımlanmış yazı");
    await expect(page.locator("time")).toHaveText("07 Ara 2026");
    await expect(page.locator("time")).toHaveAttribute(
      "datetime",
      "2026-12-06T22:30:00.000Z",
    );
  });

  for (const [name, slug, secretTitle] of [
    ["taslak", "e2e-taslak", "E2E gizli taslak yazı"],
    [
      "zamanı gelmemiş zamanlanmış",
      "e2e-zamanlanmis",
      "E2E gizli zamanlanmış yazı",
    ],
    ["yalnız haber olan slug", "e2e-haber", "E2E yalnız haber"],
  ] as const) {
    test(`${name}, var olmayan slug ile aynı 404`, async ({ page }) => {
      const missing = await notFoundView(page, "/blog/hic-olmayan-yazi");
      const hidden = await notFoundView(page, `/blog/${slug}`);

      expect(missing.status).toBe(404);
      expect(hidden.status).toBe(404);
      expect(hidden.title).toBe(missing.title);
      expect(hidden.h1).toEqual(missing.h1);
      expect(hidden.text).toBe(missing.text);
      expect(hidden.html).not.toContain(secretTitle);
    });
  }

  test("geçersiz slug 404", async ({ page }) => {
    const missing = await notFoundView(page, "/blog/hic-olmayan-yazi");
    const invalid = await notFoundView(page, "/blog/Gecersiz_Slug");

    expect(invalid.status).toBe(404);
    expect(invalid.title).toBe(missing.title);
    expect(invalid.h1).toEqual(missing.h1);
    expect(invalid.text).toBe(missing.text);
  });

  // Önbellek eklenirse (ör. revalidate, generateStaticParams) bu test kırmızı olur (AC-7, Known traps 2).
  test("taslağa çekilen ve silinen yazı çalışan sunucuda hemen 404", async ({
    page,
  }) => {
    const prisma = createPrismaClient(databaseUrl);
    try {
      const published = {
        type: PostType.BLOG,
        status: PostStatus.PUBLISHED,
        publishedAt: new Date("2026-12-06T22:30:00Z"),
      };
      await prisma.post.createMany({
        data: [
          { ...published, slug: "e2e-geri-cekilecek", title: "Geri çekilecek" },
          { ...published, slug: "e2e-silinecek", title: "Silinecek" },
        ],
      });

      expect((await page.goto("/blog/e2e-geri-cekilecek"))?.status()).toBe(200);
      expect((await page.goto("/blog/e2e-silinecek"))?.status()).toBe(200);

      await prisma.post.update({
        where: {
          type_slug: { type: PostType.BLOG, slug: "e2e-geri-cekilecek" },
        },
        data: { status: PostStatus.DRAFT },
      });
      await prisma.post.delete({
        where: { type_slug: { type: PostType.BLOG, slug: "e2e-silinecek" } },
      });

      expect((await page.goto("/blog/e2e-geri-cekilecek"))?.status()).toBe(404);
      expect((await page.goto("/blog/e2e-silinecek"))?.status()).toBe(404);
    } finally {
      await prisma.$disconnect();
    }
  });

  test("veritabanı yokken 500 ve ayrıntısız gövde", async ({ request }) => {
    const response = await request.get(
      "http://localhost:3101/blog/e2e-yayinda",
    );
    const body = await response.text();

    expect(response.status()).toBe(500);
    for (const detail of [
      "postgresql://",
      "127.0.0.1:1",
      "e2e:e2e",
      "ECONNREFUSED",
      "PrismaClient",
    ]) {
      expect(body).not.toContain(detail);
    }
    expect(body).not.toMatch(/\n\s+at \S+ \(/);
  });
});
