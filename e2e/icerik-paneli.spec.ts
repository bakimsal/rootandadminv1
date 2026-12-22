// Panel çerçevesi (spec 0101). Gerçek panel oturum istediği için görünüm ve davranış, aynı çerçeveyi
// gösteren bileşen sayfasındaki tam ekran örnekte sınanır; gerçek yerleşim src/ui/panel/panel.test.tsx'te.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import tokens from "../design/figma-tokens.json" with { type: "json" };

const renk = (ad: keyof typeof tokens.colors) => {
  const [r, g, b] = [1, 3, 5].map((i) =>
    parseInt(tokens.colors[ad].slice(i, i + 2), 16),
  );
  return `rgb(${r}, ${g}, ${b})`;
};
const VURGU = "rgba(34, 211, 238, 0.12)"; // accent/muted

const BOLUMLER = [
  ["Gösterge Paneli", "/yonetim"],
  ["Bloglar", "/yonetim/bloglar"],
  ["Haberler", "/yonetim/haberler"],
  ["Kategoriler & Etiketler", "/yonetim/kategoriler"],
  ["Medya", "/yonetim/medya"],
  ["Yazarlar", "/yonetim/yazarlar"],
  ["Ayarlar", "/yonetim/ayarlar"],
];

async function ac(
  page: Page,
  {
    yol = "/yonetim",
    en = 1440,
    boy = 900,
    ad = "Abdulbaki İmsal",
  }: { yol?: string; en?: number; boy?: number; ad?: string } = {},
) {
  await page.setViewportSize({ width: en, height: boy });
  // Yalnız `#` değişince sayfa yenilenmez; her açılış temiz başlasın.
  await page.goto("about:blank");
  await page.goto(
    `/gelistirme/bilesenler#${new URLSearchParams({ panel: yol, ad })}`,
  );
  await expect(page.locator("[data-panel]")).toBeVisible();
  // Örnek hazır: bileşen sayfası gizlendi ve sayfa başa alındı (panel-ornegi.client.tsx).
  await expect(
    page.locator("main", { has: page.locator("#bolum-panel") }),
  ).toBeHidden();
}

const kutu = async (page: Page, secici: string) =>
  (await page.locator(secici).boundingBox())!;
const ustCubuk = (page: Page) => page.getByRole("banner");
// Üst çubukta yazan bölüm adı (menüdeki bağlantı değil).
const bolumAdi = (page: Page) => page.locator("header:visible > p");
const menuDugmesi = (page: Page) =>
  page.getByRole("button", { name: "Yönetim menüsünü aç" });
const cekmece = (page: Page) => page.getByRole("dialog", { name: "Menü" });
const yatayKayma = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("panel çerçevesi (spec 0101)", () => {
  for (const sunucu of ["http://localhost:3100", "http://localhost:3101"]) {
    test(`oturumsuz yanıtta çerçeveden ve yazardan iz yok (${sunucu}) (AC-1)`, async ({
      request,
    }) => {
      // Sayfa isteği ve Next.js'in sayfalar arası geçiş (RSC) isteği.
      for (const [yol, headers] of [
        ["/yonetim", {}],
        ["/yonetim?_rsc", { rsc: "1" }],
      ] as [string, Record<string, string>][]) {
        const yanit = await request.get(`${sunucu}${yol}`, {
          maxRedirects: 0,
          headers,
        });
        const metin = `${JSON.stringify(yanit.headers())}${await yanit.text()}`;
        expect(metin).toContain("/yonetim/giris");
        for (const iz of [
          ...BOLUMLER.map(([ad]) => ad),
          "Çıkış Yap",
          "Yönetici",
          "YÖNETİM ALANI",
          "Yeni İçerik",
          "data-panel",
          "kullanici",
          "Abdulbaki",
          "Buğra",
        ]) {
          expect(metin).not.toContain(iz);
        }
      }
    });
  }

  for (const en of [1024, 1440]) {
    test(`${en} px: menü solda, üst çubuk üstte, sayfa kayınca yerinde (AC-3)`, async ({
      page,
    }) => {
      await ac(page, { en });
      await expect(menuDugmesi(page)).toBeHidden();
      const olc = async () => [
        await kutu(page, "aside"),
        await kutu(page, "header:visible >> nth=0"),
      ];
      const once = await olc();
      expect(once).toEqual([
        { x: 0, y: 0, width: 260, height: 900 },
        { x: 260, y: 0, width: en - 260, height: 64 },
      ]);

      await page.evaluate(() => window.scrollTo(0, 400));
      expect(await page.evaluate(() => window.scrollY)).toBe(400);
      expect(await olc()).toEqual(once);

      for (const oge of [page.locator("aside"), ustCubuk(page)]) {
        await expect(oge).toHaveCSS("background-color", renk("bg/surface"));
      }
      await expect(page.locator("aside")).toHaveCSS(
        "border-right-color",
        renk("border/default"),
      );
      await expect(ustCubuk(page)).toHaveCSS(
        "border-bottom-color",
        renk("border/default"),
      );
      for (const baglanti of await page.locator("aside nav a").all()) {
        await expect(baglanti).toHaveCSS("font-size", "14px");
      }
      const ad = bolumAdi(page);
      await expect(ad).toHaveText("Gösterge Paneli");
      await expect(ad).toHaveCSS("font-size", "16px");
      await expect(ad).toHaveCSS("font-weight", "600");
    });
  }

  test("bulunulan bölüm renkle ve durumla bildirilir, üst çubuk adını yazar (AC-4)", async ({
    page,
  }) => {
    for (const [ad, yol] of [
      ...BOLUMLER,
      ["Bloglar", "/yonetim/bloglar/yeni"],
    ]) {
      await ac(page, { yol });
      const menu = page.getByRole("navigation", { name: "Yönetim menüsü" });
      const baglantilar = menu.getByRole("link");
      expect(
        await baglantilar.evaluateAll((liste) =>
          liste.map((el) => [el.textContent, el.getAttribute("href")]),
        ),
      ).toEqual(BOLUMLER);
      const burada = menu.locator("[aria-current=page]");
      await expect(burada).toHaveText([ad]);
      await expect(burada).toHaveCSS("background-color", VURGU);
      await expect(burada).toHaveCSS("color", renk("accent/primary"));
      await expect(burada).toHaveCSS("font-weight", "600");
      await expect(bolumAdi(page)).toHaveText(ad);
    }
    const digeri = page.getByRole("link", { name: "Medya" });
    await expect(digeri).toHaveCSS("color", renk("text/secondary"));
    await digeri.hover();
    await expect(digeri).toHaveCSS("color", renk("accent/primary"));
    await expect(digeri).toHaveCSS("background-color", VURGU);
    await page.mouse.down();
    await expect(digeri).toHaveCSS("background-color", renk("bg/elevated"));
    await page.mouse.up();
  });

  test("dar ekranda çekmece dört yolla kapanır, odak düğmeye döner (AC-5)", async ({
    page,
  }) => {
    await ac(page, { en: 375, boy: 812, yol: "/yonetim/bloglar" });
    await expect(page.locator("aside")).toBeHidden();
    await expect(cekmece(page)).toBeHidden();

    const kapatmaYollari: [string, () => Promise<void>][] = [
      [
        "kapatma düğmesi",
        () =>
          page.getByRole("button", { name: "Yönetim menüsünü kapat" }).click(),
      ],
      ["perde", () => page.mouse.click(350, 400)],
      ["Esc", () => page.keyboard.press("Escape")],
      [
        "bağlantı",
        () => cekmece(page).getByRole("link", { name: "Haberler" }).click(),
      ],
    ];
    for (const [ad, kapat] of kapatmaYollari) {
      await menuDugmesi(page).click();
      await expect(cekmece(page), ad).toBeVisible();
      expect(await kutu(page, "dialog"), ad).toEqual({
        x: 0,
        y: 0,
        width: 300,
        height: 812,
      });
      await kapat();
      await expect(cekmece(page), ad).toBeHidden();
      await expect(menuDugmesi(page), ad).toBeFocused();
    }
    await expect(bolumAdi(page)).toHaveText("Haberler");
  });

  test("bağlantı seçmek açık menüleri kendisi kapatır (AC-5, AC-7, doğrulama V-1)", async ({
    page,
  }) => {
    // Örnekte bağlantı `#`'i değiştirir ve `popstate` üretir; menüyü geri hareketi dinleyicisi kapatmasın.
    await page.addInitScript(() =>
      window.addEventListener(
        "popstate",
        (olay) => olay.stopImmediatePropagation(),
        { capture: true },
      ),
    );
    await ac(page, { en: 375, boy: 812 });
    await menuDugmesi(page).click();
    await cekmece(page).getByRole("link", { name: "Haberler" }).click();
    await expect(bolumAdi(page)).toHaveText("Haberler");
    await expect(cekmece(page)).toBeHidden();
    await expect(menuDugmesi(page)).toBeFocused();

    await ac(page);
    const dugme = page.getByRole("button", { name: "+ Yeni İçerik" });
    for (const [secenek, bolum] of [
      ["Yeni Blog", "Bloglar"],
      ["Yeni Haber", "Haberler"],
    ]) {
      await dugme.click();
      await page.getByRole("link", { name: secenek }).click();
      await expect(bolumAdi(page)).toHaveText(bolum);
      await expect(page.getByRole("link", { name: secenek })).toHaveCount(0);
      await expect(dugme).toBeFocused();
    }
  });

  test("çekmecenin boş yerine tıklamak kapatmaz (AC-5)", async ({ page }) => {
    await ac(page, { en: 375, boy: 812 });
    await menuDugmesi(page).click();
    await page.mouse.click(150, 790);
    await page.mouse.click(4, 4);
    await expect(cekmece(page)).toBeVisible();
  });

  test("çekmece açıkken odak içinde kalır, arkadaki sayfa kaymaz ve kullanılmaz (AC-5)", async ({
    page,
  }) => {
    await ac(page, { en: 375, boy: 812 });
    await page.evaluate(() => window.scrollTo(0, 100));
    await menuDugmesi(page).click();
    const icinde = () =>
      page.evaluate(() => {
        const odak = document.activeElement;
        // Tarayıcının kendi arayüzüne geçince belge odağı <body>'dedir; arkadaki sayfa değildir.
        return odak === document.body || !!odak?.closest("dialog");
      });
    expect(await icinde()).toBe(true);
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press("Tab");
      expect(await icinde()).toBe(true);
    }
    for (const x of [150, 350]) {
      await page.mouse.move(x, 400);
      await page.mouse.wheel(0, 600);
    }
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.scrollY)).toBe(100);

    await page.keyboard.press("Escape");
    await page.mouse.wheel(0, 200);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(100);
  });

  test("çekmece açıkken ekran genişlerse kapanır, sayfa kullanılır (AC-6)", async ({
    page,
  }) => {
    await ac(page, { en: 1023 });
    await menuDugmesi(page).click();
    await expect(cekmece(page)).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 900 });
    await expect(cekmece(page)).toBeHidden();
    await expect(page.locator("aside")).toBeVisible();
    await page.mouse.move(600, 500);
    await page.mouse.wheel(0, 300);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
    await page.getByRole("link", { name: "Medya" }).click();
    await expect(bolumAdi(page)).toHaveText("Medya");
  });

  test("+ Yeni İçerik fareyle ve klavyeyle açılır, kapanır (AC-7)", async ({
    page,
  }) => {
    await ac(page);
    const dugme = page.getByRole("button", { name: "+ Yeni İçerik" });
    const blog = page.getByRole("link", { name: "Yeni Blog" });
    const haber = page.getByRole("link", { name: "Yeni Haber" });
    await expect(blog).toHaveCount(0);
    await expect(dugme).toHaveAttribute("aria-expanded", "false");

    await dugme.click();
    await expect(dugme).toHaveAttribute("aria-expanded", "true");
    await expect(blog).toHaveAttribute("href", "/yonetim/bloglar/yeni");
    await expect(haber).toHaveAttribute("href", "/yonetim/haberler/yeni");
    await dugme.click();
    await expect(blog).toHaveCount(0);

    await dugme.click();
    await page.mouse.click(600, 600);
    await expect(blog).toHaveCount(0);

    await dugme.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(blog).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(haber).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(haber).toHaveCount(0);
    await expect(dugme).toBeFocused();

    // Klavyeyle menüden çıkmak da kapatır.
    await page.keyboard.press("Enter");
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    await expect(blog).toHaveCount(0);

    await dugme.click();
    await haber.click();
    await expect(haber).toHaveCount(0);
    await expect(dugme).toBeFocused(); // review I-1
    await expect(bolumAdi(page)).toHaveText("Haberler");
  });

  for (const en of [375, 1440]) {
    test(`${en} px: klavyenin ilk durağı İçeriğe geç (AC-8)`, async ({
      page,
    }) => {
      await ac(page, { en });
      const gec = page.getByRole("link", { name: "İçeriğe geç" });
      await expect(gec).not.toBeInViewport();
      await page.keyboard.press("Tab");
      await expect(gec).toBeFocused();
      await expect(gec).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Enter");
      await expect(page.locator("#panel-icerik")).toBeFocused();
      // Başlık yapışkan üst çubuğun altında kalmaz (review M-1).
      const baslik = await page
        .getByRole("heading", { level: 1 })
        .boundingBox();
      expect(baslik!.y).toBeGreaterThanOrEqual(64);
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("button", { name: "Örneği kapat" }),
      ).toBeFocused();
    });
  }

  test("geri gezerken odaklanan öğe üst çubuğun altında kalmaz (AC-8, review M-1)", async ({
    page,
  }) => {
    for (const en of [375, 1440]) {
      await ac(page, { en });
      await page.locator("#panel-icerik main > p").evaluateAll((liste) => {
        for (const p of liste) {
          p.innerHTML = `<a href="#x">${p.textContent}</a>`;
        }
      });
      const baglantilar = page.locator("#panel-icerik main > p > a");
      const sayi = await baglantilar.count();
      expect(sayi).toBeGreaterThan(25);
      await baglantilar.last().focus();
      for (let i = sayi - 1; i > 0; i--) {
        await page.keyboard.press("Shift+Tab");
        const ust = await page.evaluate(
          () => document.activeElement!.getBoundingClientRect().top,
        );
        // Odak halkası (2 px + 2 px boşluk) da çubuğun altına girmez.
        expect(ust, `${en} px, ${i}. bağlantı`).toBeGreaterThanOrEqual(68);
      }
    }
  });

  test("tarayıcının geri hareketi açık menüleri kapatır (review L-1)", async ({
    page,
  }) => {
    await ac(page, { en: 375, boy: 812, yol: "/yonetim/bloglar" });
    const gec = async (ad: string) => {
      await menuDugmesi(page).click();
      await cekmece(page).getByRole("link", { name: ad }).click();
      await expect(bolumAdi(page)).toHaveText(ad);
    };
    await gec("Haberler");
    await menuDugmesi(page).click();
    await page.goBack();
    await expect(bolumAdi(page)).toHaveText("Bloglar");
    await expect(cekmece(page)).toBeHidden();
    await page.mouse.move(150, 400);
    await page.mouse.wheel(0, 300);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("link", { name: "Medya" }).click();
    await page.getByRole("button", { name: "+ Yeni İçerik" }).click();
    await page.goBack();
    await expect(bolumAdi(page)).toHaveText("Bloglar");
    await expect(page.getByRole("link", { name: "Yeni Blog" })).toHaveCount(0);
    // Aynı adrese ileri gelince kendiliğinden yeniden açılmaz.
    await page.goForward();
    await expect(bolumAdi(page)).toHaveText("Medya");
    await expect(page.getByRole("link", { name: "Yeni Blog" })).toHaveCount(0);
  });

  test("adresin yalnız sonu değişse de geri hareketi menüleri kapatır, odak düğmeye döner (review R2-L-1, R2-I-1)", async ({
    page,
  }) => {
    // Bölüm aynı kalır, yalnız adresin geri kalanı değişir (gerçek panelde `?sayfa=2` gibi).
    const sonuDegistir = () =>
      page.evaluate(() => {
        window.location.hash += "&sayfa=2";
      });
    await ac(page, { en: 375, boy: 812, yol: "/yonetim/bloglar" });
    await sonuDegistir();
    await menuDugmesi(page).click();
    await page.goBack();
    await expect(cekmece(page)).toBeHidden();
    await expect(menuDugmesi(page)).toBeFocused();
    await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");

    await ac(page, { yol: "/yonetim/bloglar" });
    await sonuDegistir();
    const dugme = page.getByRole("button", { name: "+ Yeni İçerik" });
    await dugme.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Yeni Blog" })).toBeFocused();
    await page.goBack();
    await expect(page.getByRole("link", { name: "Yeni Blog" })).toHaveCount(0);
    await expect(dugme).toBeFocused();
  });

  test("sayfa kaydırma payını kendi sınıfıyla değiştirebilir (review R2-L-2)", async ({
    page,
  }) => {
    await ac(page);
    const paylar = await page.evaluate(() => {
      // Tailwind sınıfıyla aynı katman ve özgüllük; başa konur ki yalnız sırayla kazanmasın.
      const stil = document.createElement("style");
      stil.textContent =
        "@layer utilities { .sayfanin-payi { scroll-margin-top: 0 } }";
      document.head.prepend(stil);
      const [kendi, varsayilan] = document.querySelectorAll(
        "#panel-icerik main > p",
      );
      kendi.classList.add("sayfanin-payi");
      return [kendi, varsayilan].map(
        (el) => getComputedStyle(el).scrollMarginTop,
      );
    });
    expect(paylar).toEqual(["0px", "72px"]);
  });

  test("klavye odağı her menü öğesinde camgöbeği halkayla görünür (review L-3)", async ({
    page,
  }) => {
    const gez = async (adim: number) => {
      const adlar: string[] = [];
      for (let i = 0; i < adim; i++) {
        await page.keyboard.press("Tab");
        const odak = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const s = getComputedStyle(el);
          return {
            ad: el.ariaLabel || el.textContent!.trim(),
            halka: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`,
          };
        });
        expect(odak.halka, odak.ad).toBe(`solid 2px ${renk("accent/primary")}`);
        adlar.push(odak.ad);
      }
      return adlar;
    };
    const bolumler = BOLUMLER.map(([ad]) => ad);

    await ac(page);
    expect(await gez(10)).toEqual([
      "İçeriğe geç",
      ...bolumler,
      "Çıkış Yap",
      "+ Yeni İçerik",
    ]);
    await page.keyboard.press("Enter");
    expect(await gez(2)).toEqual(["Yeni Blog", "Yeni Haber"]);

    await ac(page, { en: 375, boy: 812 });
    expect(await gez(2)).toEqual(["İçeriğe geç", "Yönetim menüsünü aç"]);
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("button", { name: "Yönetim menüsünü kapat" }),
    ).toBeFocused();
    expect(await gez(8)).toEqual([...bolumler, "Çıkış Yap"]);
  });

  test("görünen bağlantılar panel sayfalarına arka planda istek göndermez (review L-3)", async ({
    page,
  }) => {
    const istekler: string[] = [];
    page.on("request", (istek) => {
      const { pathname } = new URL(istek.url());
      if (pathname.startsWith("/yonetim")) istekler.push(istek.url());
    });
    await ac(page);
    await page.getByRole("button", { name: "+ Yeni İçerik" }).click();
    await page.getByRole("link", { name: "Yeni Blog" }).hover();
    await page.getByRole("link", { name: "Medya" }).hover();
    await page.waitForLoadState("networkidle");
    expect(istekler).toEqual([]);
  });

  test("menüde ve üst çubukta gezmek sayfayı kaydırmaz (review M-1)", async ({
    page,
  }) => {
    await ac(page);
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.locator("aside a").first().focus();
    for (let i = 0; i < 8; i++) await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", { name: "+ Yeni İçerik" }),
    ).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(300);
  });

  test("yazar kutusu: baş harfler, uzun ad, alçak ekran; arama ve zil yok (AC-9)", async ({
    page,
  }) => {
    const uzun = "Çok Uzun Bir Adı Olan Örnek Yazar Kişisi Soyadıuzunoğulları";
    await ac(page, { ad: uzun, boy: 500 });
    const menu = page.locator("aside");
    await expect(menu.getByText("ÇS", { exact: true })).toHaveCount(1);
    await expect(menu.getByText("Yönetici")).toHaveCount(1);
    const ad = menu.getByText(uzun);
    expect(await ad.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
      true,
    );
    expect((await ad.boundingBox())!.height).toBe(17);
    expect(await menu.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
      0,
    );

    const cikis = menu.getByRole("button", { name: "Çıkış Yap" });
    await expect(cikis).not.toBeInViewport();
    await menu.hover();
    await page.mouse.wheel(0, 1000);
    await expect(cikis).toBeInViewport({ ratio: 1 });

    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /bildirim/i })).toHaveCount(
      0,
    );

    await ac(page, { ad: uzun, en: 375, boy: 500 });
    await menuDugmesi(page).click();
    const mobilCikis = cekmece(page).getByRole("button", {
      name: "Çıkış Yap",
    });
    await expect(mobilCikis).not.toBeInViewport();
    await page.mouse.move(150, 300);
    await page.mouse.wheel(0, 1000);
    await expect(mobilCikis).toBeInViewport({ ratio: 1 });
  });

  for (const [hal, en, acilan] of [
    ["geniş, kapalı", 1440, null],
    ["geniş, yeni içerik açık", 1440, "+ Yeni İçerik"],
    ["geniş, çıkış hatası", 1440, "Çıkış Yap"], // spec 0102, AC-9
    ["dar, kapalı", 375, null],
    ["dar, çekmece açık", 375, "Yönetim menüsünü aç"],
  ] as const) {
    test(`erişilebilirlik denetimi: ${hal} (AC-10)`, async ({ page }) => {
      await ac(page, { en });
      if (acilan) await page.getByRole("button", { name: acilan }).click();
      if (acilan === "Çıkış Yap") {
        await expect(page.locator("aside").getByRole("alert")).toBeVisible();
      }
      const sonuc = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        sonuc.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target)}`),
      ).toEqual([]);
    });
  }

  test("360 px'te yatay kaydırma yok (AC-10)", async ({ page }) => {
    await ac(page, { en: 360, boy: 640, yol: "/yonetim/kategoriler" });
    expect(await yatayKayma(page)).toBe(0);
    await menuDugmesi(page).click();
    expect(await yatayKayma(page)).toBe(0);
    expect((await kutu(page, "dialog")).width).toBe(300);
  });

  test.describe("dokunmatik ekran", () => {
    test.use({ hasTouch: true, isMobile: true });

    for (const [en, acilan] of [
      [375, "Yönetim menüsünü aç"],
      [1180, "+ Yeni İçerik"],
    ] as const) {
      test(`${en} px: tıklanan her öğe en az 44 × 44 px (AC-10)`, async ({
        page,
      }) => {
        await ac(page, { en });
        const kucukler = () =>
          page
            .locator("[data-panel]")
            .locator("a:visible, button:visible")
            .evaluateAll((liste) =>
              liste.map((el) => {
                const { width, height } = el.getBoundingClientRect();
                return { ad: el.textContent || el.ariaLabel, width, height };
              }),
            );
        const kapali = await kucukler();
        await page.getByRole("button", { name: acilan }).tap();
        const hepsi = [...kapali, ...(await kucukler())];
        expect(hepsi.length).toBeGreaterThan(12);
        expect(
          hepsi.filter(({ width, height }) => width < 44 || height < 44),
        ).toEqual([]);
      });
    }
  });
});
