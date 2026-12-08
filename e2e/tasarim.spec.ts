// Tasarım temelleri (spec 0006): temel görünüm, yazı tiplerinin kaynağı.
import { expect, test } from "@playwright/test";

const GOOGLE_FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

test.describe("tasarım temelleri (spec 0006)", () => {
  test("blog sayfası Figma'nın temel görünümüyle açılır (AC-2)", async ({
    page,
  }) => {
    await page.goto("/blog/e2e-yayinda");
    const body = await page.evaluate(() => {
      const s = getComputedStyle(document.body);
      return {
        background: s.backgroundColor,
        color: s.color,
        fontFamily: s.fontFamily,
        fontSize: s.fontSize,
        lineHeight: s.lineHeight,
        fontWeight: s.fontWeight,
      };
    });
    expect(body.background).toBe("rgb(10, 14, 20)"); // bg/base
    expect(body.color).toBe("rgb(229, 231, 235)"); // text/primary
    expect(body.fontFamily).toMatch(/Inter/);
    expect(body.fontSize).toBe("16px"); // Body
    expect(body.lineHeight).toBe("26px");
    expect(body.fontWeight).toBe("400");
  });

  test("yazı tipleri siteden gelir, Türkçe harfler aynı yazı tipiyle çizilir (AC-3)", async ({
    page,
    baseURL,
  }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));

    await page.goto("/blog/e2e-yayinda");
    await page.evaluate(() => document.fonts.ready);

    const hosts = requests.map((url) => new URL(url).hostname);
    for (const host of GOOGLE_FONT_HOSTS) expect(hosts).not.toContain(host);

    const fontFiles = requests.filter((url) => url.endsWith(".woff2"));
    expect(fontFiles.length).toBeGreaterThan(0);
    for (const url of fontFiles) {
      expect(new URL(url).origin).toBe(new URL(baseURL!).origin);
    }

    // Sayfadaki "ı" ve "ş" (latin-ext) Inter'in yüklenmiş bir yüzüyle karşılanıyor.
    const covered = await page.evaluate(() => {
      const inRange = (range: string, code: number) =>
        range.split(",").some((part) => {
          const [from, to] = part
            .trim()
            .replace(/^U\+/i, "")
            .split("-")
            .map((h) => parseInt(h, 16));
          return code >= from && code <= (to ?? from);
        });
      const family = getComputedStyle(document.body)
        .fontFamily.split(",")[0]
        .replaceAll(/["']/g, "")
        .trim();
      return [0x131, 0x15f, 0x11f, 0x130].map((code) =>
        [...document.fonts].some(
          (face) =>
            face.family.replaceAll(/["']/g, "") === family &&
            inRange(face.unicodeRange, code),
        ),
      );
    });
    expect(covered).toEqual([true, true, true, true]);

    const loaded = await page.evaluate(
      () =>
        [...document.fonts].filter((face) => face.status === "loaded").length,
    );
    expect(loaded).toBeGreaterThan(0);
  });
});
