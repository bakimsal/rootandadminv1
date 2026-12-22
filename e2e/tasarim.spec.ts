// Tasarım temelleri (spec 0006): temel görünüm, yazı tiplerinin kaynağı, bileşen sayfası.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import tokens from "../design/figma-tokens.json" with { type: "json" };

const GOOGLE_FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const BILESENLER = "/gelistirme/bilesenler";
// 3101: bileşen sayfası ayarı olmadan çalışan sunucu (canlı ve ön izlemedeki gibi).
const KAPALI = "http://localhost:3101";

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

  // Review L-3: blog sayfası ve bileşen sayfası; Inter ve JetBrains Mono.
  for (const path of ["/blog/e2e-yayinda", BILESENLER]) {
    test(`yazı tipleri siteden gelir, Türkçe harfler aynı yazı tipiyle çizilir: ${path} (AC-3)`, async ({
      page,
      baseURL,
    }) => {
      const requests: string[] = [];
      page.on("request", (request) => requests.push(request.url()));

      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);

      const hosts = requests.map((url) => new URL(url).hostname);
      for (const host of GOOGLE_FONT_HOSTS) expect(hosts).not.toContain(host);

      const fontFiles = requests.filter((url) => url.endsWith(".woff2"));
      expect(fontFiles.length).toBeGreaterThan(0);
      for (const url of fontFiles) {
        expect(new URL(url).origin).toBe(new URL(baseURL!).origin);
      }

      // ı, ş, ğ, İ (latin-ext) her iki yazı tipinin tanımlı bir yüzüyle karşılanıyor.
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
        const root = getComputedStyle(document.documentElement);
        return ["--font-inter", "--font-jetbrains-mono"].map((variable) => {
          const family = root
            .getPropertyValue(variable)
            .split(",")[0]
            .replaceAll(/["']/g, "")
            .trim();
          return {
            variable,
            family,
            codes: [0x131, 0x15f, 0x11f, 0x130].map((code) =>
              [...document.fonts].some(
                (face) =>
                  face.family.replaceAll(/["']/g, "") === family &&
                  inRange(face.unicodeRange, code),
              ),
            ),
          };
        });
      });
      for (const { variable, family, codes } of covered) {
        expect(family, variable).not.toBe("");
        expect(codes, variable).toEqual([true, true, true, true]);
      }

      const loaded = await page.evaluate(
        () =>
          [...document.fonts].filter((face) => face.status === "loaded").length,
      );
      expect(loaded).toBeGreaterThan(0);
    });
  }

  test("bileşen sayfası açıkken temelleri gösterir (AC-4)", async ({
    page,
  }) => {
    const response = await page.goto(BILESENLER);
    expect(response?.status()).toBe(200);

    const colors = Object.entries(tokens.colors);
    await expect(page.locator("[data-renk]")).toHaveCount(colors.length);
    for (const [name, value] of colors) {
      const item = page.locator(`[data-renk="${name}"]`);
      await expect(item).toContainText(name);
      await expect(item).toContainText(value);
      // Renk kutusu gerçekten o rengi gösteriyor (değişken CSS'e yazılmış).
      const [r, g, b] = [1, 3, 5].map((i) =>
        parseInt(value.slice(i, i + 2), 16),
      );
      const alpha = value.length === 9 ? parseInt(value.slice(7), 16) / 255 : 1;
      const background = await item
        .locator("[aria-hidden]")
        .evaluate((el) => getComputedStyle(el).backgroundColor);
      const channels = background.match(/[\d.]+/g)!.map(Number);
      expect(channels.slice(0, 3), name).toEqual([r, g, b]);
      expect(channels[3] ?? 1, name).toBeCloseTo(alpha, 2);
    }

    const styles = Object.keys(tokens.typography);
    await expect(page.locator("[data-yazi-stili]")).toHaveCount(styles.length);
    for (const name of styles) {
      await expect(page.locator(`[data-yazi-stili="${name}"]`)).toContainText(
        /Ağ güvenliği, şifreleme ve İstanbul/i,
      );
    }

    // Her stilin örneği Figma'daki aile, boyut, satır yüksekliği, kalınlık ve harf aralığıyla çiziliyor
    // (doğrulama notu: AC-1'de stil başına aile denetlenmiyordu).
    const families: Record<string, string> = {
      Inter: "--font-inter",
      "JetBrains Mono": "--font-jetbrains-mono",
    };
    for (const [name, style] of Object.entries(tokens.typography)) {
      const sample = page.locator(`[data-yazi-stili="${name}"] [data-ornek]`);
      const computed = await sample.evaluate((el, variable) => {
        const s = getComputedStyle(el);
        const expectedFamily = getComputedStyle(document.documentElement)
          .getPropertyValue(variable)
          .split(",")[0]
          .replaceAll(/["']/g, "")
          .trim();
        return {
          first: s.fontFamily.split(",")[0].replaceAll(/["']/g, "").trim(),
          expectedFamily,
          size: s.fontSize,
          lineHeight: s.lineHeight,
          weight: s.fontWeight,
          letterSpacing: s.letterSpacing,
        };
      }, families[style.family]);
      expect(computed.first, name).toBe(computed.expectedFamily);
      expect(computed.size, name).toBe(`${style.size}px`);
      expect(computed.lineHeight, name).toBe(`${style.lineHeight}px`);
      expect(computed.weight, name).toBe(String(style.weight));
      expect(computed.letterSpacing, name).toBe(
        style.letterSpacingPercent
          ? `${(style.size * style.letterSpacingPercent) / 100}px`
          : "normal",
      );
    }

    await expect(page.locator("[data-bosluk]")).toHaveCount(
      tokens.spacing.length,
    );
    await expect(page.locator("[data-kose]")).toHaveCount(
      Object.keys(tokens.radius).length,
    );
  });

  test("bölümler sabit sırayla gösterilir (spec 0007, AC-5)", async ({
    page,
  }) => {
    await page.goto(BILESENLER);
    // Yalnız bölüm başlıkları: sahibi bölümünün içine yeni başlık eklerse bu test değişmez.
    const sira = await page
      .locator('#renkler, h2[id^="bolum-"]')
      .evaluateAll((basliklar) => basliklar.map((baslik) => baslik.id));
    expect(sira).toEqual([
      "renkler",
      "bolum-etkilesim",
      "bolum-yonetim",
      "bolum-panel",
      "bolum-site",
      "bolum-editor",
    ]);
  });

  test("bileşen sayfası kapalıyken bulunamayan bir içerikle aynı 404 (AC-5)", async ({
    page,
  }) => {
    const view = async (path: string) => {
      const response = await page.goto(`${KAPALI}${path}`);
      // Next.js 404 başlığını akışla sonradan yazar; karşılaştırmadan önce sayfa tamamen yüklensin.
      await page.waitForLoadState("networkidle");
      return {
        status: response?.status(),
        title: await page.title(),
        text: await page.locator("body").innerText(),
      };
    };
    const closed = await view(BILESENLER);
    // Sayfa içinden notFound() ile verilen bir 404 (veritabanına gitmeden; A-2).
    const missing = await view("/blog/GECERSIZ");
    expect(missing.status).toBe(404); // review I-2

    expect(closed.status).toBe(404);
    expect(closed.title).toBe(missing.title);
    expect(closed.text).toBe(missing.text);
    expect(closed.title).not.toContain("Bileşenler");
    expect(closed.text).not.toContain("Renkler");
  });

  test("bileşen sayfası erişilebilirlik denetiminden hatasız geçer (AC-7)", async ({
    page,
  }) => {
    await page.goto(BILESENLER);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      result.violations.map((v) => `${v.id}: ${v.nodes.length} öğe`),
    ).toEqual([]);
  });
});
