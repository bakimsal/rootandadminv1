// Tasarım temelleri (spec 0006): temel görünüm, yazı tiplerinin kaynağı, bileşen sayfası.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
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

test.describe("etkileşim bileşenleri (spec 0100)", () => {
  const renk = (ad: keyof typeof tokens.colors) => {
    const onalti = tokens.colors[ad];
    const [r, g, b] = [1, 3, 5].map((i) =>
      parseInt(onalti.slice(i, i + 2), 16),
    );
    return onalti.length === 9
      ? `rgba(${r}, ${g}, ${b}, ${Math.round((parseInt(onalti.slice(7), 16) / 255) * 100) / 100})`
      : `rgb(${r}, ${g}, ${b})`;
  };
  const YOK = "rgba(0, 0, 0, 0)";

  const stil = (oge: Locator) =>
    oge.evaluate((el) => {
      const s = getComputedStyle(el);
      const kutu = el.getBoundingClientRect();
      return {
        zemin: s.backgroundColor,
        yazi: s.color,
        kenarlik: s.borderTopColor,
        halka: s.outlineStyle === "none" ? "yok" : s.outlineWidth,
        halkaRengi: s.outlineColor,
        halkaBoslugu: s.outlineOffset,
        golge: s.boxShadow,
        kose: s.borderTopLeftRadius,
        boyut: s.fontSize,
        satir: s.lineHeight,
        kalinlik: s.fontWeight,
        icBosluk: parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth),
        gorunurluk: s.opacity,
        en: kutu.width,
        boy: kutu.height,
      };
    });

  // Öğenin arkasındaki katmanlar üst üste bindirilerek yazının gerçek karşıtlığı (WCAG).
  const karsitlik = (oge: Locator, sozde?: "::placeholder") =>
    oge.evaluate((el, sozde) => {
      const t = Object.assign(document.createElement("canvas"), {
        width: 1,
        height: 1,
      }).getContext("2d", { willReadFrequently: true })!;
      const zincir: Element[] = [];
      for (let e: Element | null = el; e; e = e.parentElement) zincir.push(e);
      const piksel = () => [...t.getImageData(0, 0, 1, 1).data].slice(0, 3);
      const boya = (deger: string) => {
        t.fillStyle = deger;
        t.fillRect(0, 0, 1, 1);
      };
      for (const e of zincir.reverse()) {
        boya(getComputedStyle(e).backgroundColor);
      }
      const zemin = piksel();
      boya(getComputedStyle(el, sozde).color);
      const isik = (rgb: number[]) => {
        const [r, g, b] = rgb.map((x) => {
          const c = x / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [a, b] = [isik(piksel()), isik(zemin)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    }, sozde);

  const dugme = (page: Page, ad: string) =>
    page.getByRole("button", { name: ad, exact: true });

  test.beforeEach(async ({ page }) => {
    await page.goto(BILESENLER);
  });

  // [zemin, yazı, kenarlık]
  const DUGME_RENKLERI = {
    Birincil: {
      varsayilan: [renk("accent/primary"), renk("text/on-accent"), YOK],
      uzerinde: [renk("accent/hover"), renk("text/on-accent"), YOK],
      basili: [renk("accent/pressed"), renk("text/on-accent"), YOK],
    },
    İkincil: {
      varsayilan: [YOK, renk("text/primary"), renk("border/strong")],
      uzerinde: [
        renk("accent/muted"),
        renk("accent/primary"),
        renk("accent/primary"),
      ],
      basili: [
        renk("bg/elevated"),
        renk("accent/primary"),
        renk("accent/primary"),
      ],
    },
    Yalın: {
      varsayilan: [YOK, renk("text/primary"), YOK],
      uzerinde: [renk("accent/muted"), renk("accent/primary"), YOK],
      basili: [renk("bg/elevated"), renk("accent/primary"), YOK],
    },
    Tehlike: {
      varsayilan: [renk("status/danger"), renk("text/on-accent"), YOK],
      uzerinde: [renk("status/danger-hover"), renk("text/on-accent"), YOK],
      basili: [renk("status/danger-pressed"), renk("text/primary"), YOK],
    },
  };

  for (const [tur, haller] of Object.entries(DUGME_RENKLERI)) {
    test(`düğme ${tur}: üç boyut ve üç hâl Figma'daki gibi, yazı okunur (AC-1, AC-9)`, async ({
      page,
    }) => {
      for (const [boyut, boy, icBosluk] of [
        ["küçük", 32, 12],
        ["orta", 40, 16],
        ["büyük", 48, 24],
      ] as const) {
        const oge = dugme(page, `${tur} ${boyut}`);
        const renkler = async () => {
          const s = await stil(oge);
          return [s.zemin, s.yazi, s.kenarlik];
        };
        await page.mouse.move(0, 0);
        expect(await stil(oge)).toMatchObject({
          boy,
          icBosluk,
          kose: "10px",
          boyut: "14px",
          satir: "20px",
          kalinlik: "600",
        });
        expect(await renkler(), "varsayılan").toEqual(haller.varsayilan);
        expect(await karsitlik(oge)).toBeGreaterThanOrEqual(4.5);

        await oge.hover();
        expect(await renkler(), "üzerine gelme").toEqual(haller.uzerinde);
        expect(await karsitlik(oge)).toBeGreaterThanOrEqual(4.5);

        await page.mouse.down();
        expect(await renkler(), "basılı").toEqual(haller.basili);
        expect(await karsitlik(oge)).toBeGreaterThanOrEqual(4.5);
        // Fareyle tıklamada halka çıkmaz (AC-3).
        expect((await stil(oge)).halka).toBe("yok");
        await page.mouse.up();
      }
    });
  }

  test("ikon düğmesi: iki boy ve üç hâl (review L-3)", async ({ page }) => {
    for (const [ad, boy, kose, kenarlik, vurguluKenarlik] of [
      ["Düzenle", 32, "6px", renk("border/strong"), renk("accent/primary")],
      ["Menüyü aç", 44, "10px", YOK, YOK],
    ] as const) {
      const oge = dugme(page, ad);
      await page.mouse.move(0, 0);
      expect(await stil(oge)).toMatchObject({
        en: boy,
        boy,
        kose,
        kenarlik,
        zemin: YOK,
        yazi: renk("text/primary"),
      });
      await oge.hover();
      expect(await stil(oge)).toMatchObject({
        kenarlik: vurguluKenarlik,
        zemin: renk("accent/muted"),
        yazi: renk("accent/primary"),
      });
      await page.mouse.down();
      expect(await stil(oge)).toMatchObject({
        kenarlik: vurguluKenarlik,
        zemin: renk("bg/elevated"),
        yazi: renk("accent/primary"),
      });
      await page.mouse.up();
    }
  });

  test("devre dışı düğme tıklanmaz, klavyeyle gezilmez, üzerine gelince değişmez (AC-2)", async ({
    page,
  }) => {
    for (const tur of ["Birincil", "İkincil", "Yalın", "Tehlike"]) {
      const oge = dugme(page, `${tur} devre dışı`);
      const once = await stil(oge);
      expect(once.gorunurluk).toBe("0.35");
      await oge.evaluate((el) =>
        el.addEventListener("click", () => (el.dataset.tiklandi = "evet")),
      );
      await oge.click({ force: true });
      expect(await stil(oge)).toEqual(once);
      await expect(oge).not.toHaveAttribute("data-tiklandi");

      await dugme(page, `${tur} simgeli`).focus();
      await page.keyboard.press("Tab");
      await expect(oge).not.toBeFocused();
    }
  });

  test("klavye odağı 2 px camgöbeği halka, 2 px boşluk (AC-3)", async ({
    page,
  }) => {
    const halkali = {
      halka: "2px",
      halkaRengi: renk("accent/primary"),
      halkaBoslugu: "2px",
    };
    const filtre = dugme(page, "Yapay Zekâ");
    const ogeler = [
      [dugme(page, "Tehlike orta"), dugme(page, "Tehlike orta")],
      [
        page.getByRole("link", { name: "Bağlantı" }),
        page.getByRole("link", { name: "Bağlantı" }),
      ],
      [dugme(page, "Menüyü aç"), dugme(page, "Menüyü aç")],
      [dugme(page, "Düzenle"), dugme(page, "Düzenle")],
      [filtre, filtre.locator("span")],
      [
        page.getByRole("checkbox", { name: "Beni hatırla" }),
        page.getByRole("checkbox", { name: "Beni hatırla" }),
      ],
    ];
    for (const [hedef, halkaliOge] of ogeler) {
      expect((await stil(halkaliOge)).halka).toBe("yok");
      // Öncekine odaklanıp Tab ile gelinir: tarayıcı bunu klavye odağı sayar.
      await hedef.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(hedef).toBeFocused();
      expect(await stil(halkaliOge)).toMatchObject(halkali);
    }
  });

  const alan = (page: Page, tur: string, hal = "") => {
    const ad = `${tur}${hal}`;
    const rol = (
      {
        Metin: "textbox",
        "Çok satırlı": "textbox",
        Arama: "searchbox",
        Seçim: "combobox",
        Onay: "checkbox",
      } as const
    )[tur]!;
    return page.getByRole(rol, {
      name:
        tur === "Onay" ? `${ad} Yeni yazılardan haberdar olmak istiyorum.` : ad,
      exact: true,
    });
  };

  for (const [tur, boy] of [
    ["Metin", 44],
    ["Çok satırlı", 110],
    ["Arama", 44],
    ["Seçim", 44],
    ["Onay", 20],
  ] as const) {
    test(`form alanı ${tur}: beş hâl, ad, açıklama ve hata (AC-3, AC-5, AC-6)`, async ({
      page,
    }) => {
      const oge = alan(page, tur);
      await expect(oge).toHaveAccessibleDescription("Kısa bir yardım metni.");
      await expect(oge).not.toHaveAttribute("aria-invalid");
      expect(await stil(oge)).toMatchObject({
        boy,
        kose: tur === "Onay" ? "6px" : "10px",
        zemin: renk("bg/base"),
        kenarlik: renk("border/strong"),
      });

      await oge.hover();
      expect((await stil(oge)).zemin).toBe(renk("accent/muted"));
      if (tur !== "Onay") {
        expect(await karsitlik(oge)).toBeGreaterThanOrEqual(4.5);
      }
      if (tur === "Çok satırlı" || tur === "Arama") {
        const ipucu = await karsitlik(oge, "::placeholder");
        expect(ipucu).toBeGreaterThanOrEqual(4.5);
      }
      await page.mouse.move(0, 0);

      // Etikete tıklamak alana odaklanır; onay kutusunu değiştirir.
      await page
        .locator("label")
        .filter({ hasText: new RegExp(`^${tur}$`) })
        .click();
      await expect(oge).toBeFocused();
      await page.mouse.move(0, 0);
      if (tur === "Onay") {
        await expect(oge).toBeChecked();
        expect((await stil(oge)).zemin).toBe(renk("accent/primary"));
        await oge.hover();
        expect((await stil(oge)).zemin).toBe(renk("accent/hover"));
      } else {
        const odakli = await stil(oge);
        expect(odakli.kenarlik).toBe(renk("accent/primary"));
        expect(odakli.golge).toContain("0px 0px 8px 0px");
        expect(odakli.boyut).toBe("14px");
        expect(odakli.satir).toBe("22px");
      }

      const hatali = alan(page, tur, " (hatalı)");
      await expect(hatali).toHaveAttribute("aria-invalid", "true");
      await expect(hatali).toHaveAccessibleDescription("Bu alanı düzeltin.");
      expect((await stil(hatali)).kenarlik).toBe(renk("status/danger"));
      const hataMetni = page.locator(
        `[id="${await hatali.getAttribute("aria-describedby")}"]`,
      );
      await expect(hataMetni).toBeVisible();
      expect(await stil(hataMetni)).toMatchObject({
        yazi: renk("status/danger"),
        boyut: "12px",
        satir: "18px",
      });

      const kapali = alan(page, tur, " (devre dışı)");
      await expect(kapali).toBeDisabled();
      expect(await stil(kapali)).toMatchObject({
        zemin: renk("bg/elevated"),
        kenarlik: renk("border/strong"),
        ...(tur === "Onay" ? {} : { yazi: renk("text/muted") }),
      });
    });
  }

  test("gizli etiket ekranda yok, erişilebilir ad var (AC-6)", async ({
    page,
  }) => {
    await expect(
      page.getByRole("textbox", { name: "Gizli etiket", exact: true }),
    ).toBeVisible();
    const etiket = await page
      .locator("label", { hasText: "Gizli etiket" })
      .boundingBox();
    expect(etiket!.width).toBeLessThanOrEqual(1);
  });

  test("filtre dolguyla ve durumla ayrılır, klavyeyle çalışır; kategori etiketi tıklanmaz (AC-7, AC-9)", async ({
    page,
  }) => {
    const secili = page.getByRole("button", {
      name: "Tüm yazılar",
      pressed: true,
    });
    const digeri = page.getByRole("button", {
      name: "Yapay Zekâ",
      pressed: false,
    });
    const beklenen = [
      [
        secili,
        [renk("accent/primary"), renk("text/on-accent")],
        [renk("accent/hover"), renk("text/on-accent")],
        [renk("accent/pressed"), renk("text/on-accent")],
      ],
      [
        digeri,
        [renk("bg/surface"), renk("text/secondary")],
        [renk("accent/muted"), renk("accent/primary")],
        [renk("bg/elevated"), renk("accent/primary")],
      ],
    ] as const;
    for (const [filtre, varsayilan, uzerinde, basili] of beklenen) {
      const hap = filtre.locator("span");
      const renkler = async () => {
        expect(await karsitlik(hap)).toBeGreaterThanOrEqual(4.5);
        const s = await stil(hap);
        return [s.zemin, s.yazi];
      };
      await page.mouse.move(0, 0);
      expect(await stil(hap)).toMatchObject({
        boy: 28,
        icBosluk: 12,
        boyut: "12px",
        satir: "16px",
        kalinlik: "500",
      });
      expect(await renkler()).toEqual(varsayilan);
      await filtre.hover();
      expect(await renkler()).toEqual(uzerinde);
      await page.mouse.down();
      expect(await renkler()).toEqual(basili);
      await page.mouse.up();
    }

    await digeri.evaluate((el) =>
      el.addEventListener("click", () => {
        el.dataset.tik = String(Number(el.dataset.tik ?? 0) + 1);
      }),
    );
    await digeri.focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Enter");
    await expect(digeri).toHaveAttribute("data-tik", "2");

    const etiket = page
      .locator("section[aria-labelledby=bolum-etkilesim]")
      .locator("span", { hasText: /^Siber Güvenlik$/ });
    expect(await stil(etiket)).toMatchObject({
      zemin: renk("accent/muted"),
      yazi: renk("accent/primary"),
      boy: 28,
    });
    expect(
      await etiket.evaluate(
        (el) => (el as HTMLElement).tabIndex === -1 && !el.closest("a, button"),
      ),
    ).toBe(true);
  });

  test("simgeler çizilir, logo Figma ölçüsünde (AC-8)", async ({ page }) => {
    const simgeler = page.locator("[data-simge] svg");
    await expect(simgeler).toHaveCount(41);
    for (const kutu of await simgeler.evaluateAll((liste) =>
      liste.map((el) => {
        const cizim = el.querySelector("path")!.getBBox();
        return { en: el.clientWidth, cizim: cizim.width + cizim.height };
      }),
    )) {
      expect(kutu.en).toBe(20);
      expect(kutu.cizim).toBeGreaterThan(5);
    }
    const logolar = page.getByRole("img", { name: "rootandadmin" });
    await expect(logolar).toHaveCount(3);
    const boylar = await logolar.evaluateAll((liste) =>
      liste.map((el) => {
        const { width, height } = el.getBoundingClientRect();
        return [Math.round(width), Math.round(height)];
      }),
    );
    expect(boylar.map(([, boy]) => boy)).toEqual([48, 36, 64]);
    expect(boylar[2][0]).toBe(64);
    // Figma'nın değerleri: yatay 32 px yazı, 16 px boşluk; üst bilgide 24 ve 12; simge biçimi 28.
    const olculer = await logolar.evaluateAll((liste) =>
      liste.map((el) => {
        const s = getComputedStyle(el);
        return [s.fontSize, s.columnGap];
      }),
    );
    expect(olculer).toEqual([
      ["32px", "16px"],
      ["24px", "12px"],
      ["28px", "normal"],
    ]);
    // Figma'da 286 px. Linux (CI) harf genişliğini tam piksele yuvarlar: 14 harfte en çok 7 px oynar.
    expect(Math.abs(boylar[0][0] - 286)).toBeLessThanOrEqual(7);
  });

  test.describe("dokunmatik ekran", () => {
    test.use({ hasTouch: true, isMobile: true });

    test("dokunma alanı en az 44 × 44 px (AC-9, D-4)", async ({ page }) => {
      const bolum = page.locator("section[aria-labelledby=bolum-etkilesim]");
      const kutular = await bolum
        .locator("button, a, label:has(input[type=checkbox])")
        .evaluateAll((liste) =>
          liste.map((el) => {
            const { width, height } = el.getBoundingClientRect();
            return { ad: el.textContent || el.ariaLabel, width, height };
          }),
        );
      expect(kutular.length).toBeGreaterThan(30);
      // Hepsi birden söylenir: biri düzeltilince diğeri gizli kalmasın.
      expect(
        kutular.filter(({ width, height }) => width < 44 || height < 44),
      ).toEqual([]);
    });
  });
});
