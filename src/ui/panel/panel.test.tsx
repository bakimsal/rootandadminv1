// Panel yerleşimi (spec 0101). Görünüm, klavye ve çekmece: e2e/icerik-paneli.spec.ts.
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { basHarfler } from "./bas-harfler";
import { aktifBolum, PANEL_BOLUMLERI } from "./bolumler";
import { PanelCercevesi } from "./panel-cercevesi.client";

const requireSession = vi.hoisted(() => vi.fn());
const usePathname = vi.hoisted(() => vi.fn(() => "/yonetim"));
vi.mock("next/navigation", () => ({ usePathname }));
const cikisYap = vi.hoisted(() => async () => {});
vi.mock("@/src/modules/auth", () => ({ requireSession, cikisYap }));
// Vitest `@/` kısaltmasını tanımaz; gerçek bileşene yönlendirilir.
vi.mock("@/src/ui/panel", () => import("./index"));

describe("gerçek panel yerleşimi oturuma bağlı (AC-2, SA-1)", () => {
  const OTURUM = {
    kullaniciId: "kimlik-7f3a",
    eposta: "yazar@ornek.test",
    ad: "Ayşe Örnek",
  };
  const yerlesim = async () => {
    const { default: PanelLayout } =
      await import("../../../app/(admin)/yonetim/(panel)/layout");
    return (await PanelLayout({ children: "sayfa içeriği" })) as ReactElement;
  };
  beforeEach(() => {
    requireSession.mockReset();
  });

  it("oturumdaki yazarın adını gösterir", async () => {
    requireSession.mockResolvedValue(OTURUM);
    const html = renderToStaticMarkup(await yerlesim());
    expect(html).toContain("Ayşe Örnek");
    expect(html).toContain("AÖ");
    expect(html).toContain("sayfa içeriği");
  });

  it("bulunulan bölüm tarayıcının adresinden gelir (review L-2)", async () => {
    requireSession.mockResolvedValue(OTURUM);
    usePathname.mockReturnValueOnce("/yonetim/bloglar/yeni");
    const html = renderToStaticMarkup(await yerlesim());
    const burada = [
      ...html.matchAll(
        /<a aria-current="page"[^>]*>|<a [^>]*aria-current="page"[^>]*>/g,
      ),
    ];
    // Kenar çubuğunda ve çekmecede birer tane.
    expect(burada).toHaveLength(2);
    for (const [etiket] of burada) {
      expect(etiket).toContain('href="/yonetim/bloglar"');
    }
  });

  it("tarayıcıya oturumdan yalnız ad geçer", async () => {
    requireSession.mockResolvedValue(OTURUM);
    expect((await yerlesim()).props).toEqual({
      kullanici: { ad: "Ayşe Örnek" },
      cikisYap,
      children: "sayfa içeriği",
    });
  });

  it("oturum denetimi yönlendirirse çerçeve hiç üretilmez", async () => {
    requireSession.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(yerlesim()).rejects.toThrow("NEXT_REDIRECT");
  });
});

describe("bölümler (AC-4)", () => {
  // R-2 ve K-12'den; koddan türetilmez.
  const BEKLENEN: [ad: string, yol: string][] = [
    ["Gösterge Paneli", "/yonetim"],
    ["Bloglar", "/yonetim/bloglar"],
    ["Haberler", "/yonetim/haberler"],
    ["Kategoriler & Etiketler", "/yonetim/kategoriler"],
    ["Medya", "/yonetim/medya"],
    ["Yazarlar", "/yonetim/yazarlar"],
    ["Ayarlar", "/yonetim/ayarlar"],
  ];

  it("yedi bölüm sırasıyla ve adresleriyle", () => {
    expect(PANEL_BOLUMLERI.map(({ ad, yol }) => [ad, yol])).toEqual(BEKLENEN);
  });

  it.each<[yol: string, ad: string | undefined]>([
    ...BEKLENEN.map(([ad, yol]): [string, string] => [yol, ad]),
    ["/yonetim/bloglar/yeni", "Bloglar"],
    ["/yonetim/haberler/yeni", "Haberler"],
    ["/yonetim/bloglarim", undefined],
    ["/yonetim/bilinmeyen", undefined],
    ["/yonetimx", undefined],
    ["", undefined],
  ])("%s → %s", (yol, ad) => {
    expect(aktifBolum(yol)?.ad).toBe(ad);
  });

  it("bilinmeyen adreste hiçbir bağlantı belirgin değil, üst çubukta Yönetim yazar", () => {
    const html = renderToStaticMarkup(
      <PanelCercevesi
        yol="/yonetim/bilinmeyen"
        kullanici={{ ad: "A B" }}
        cikisYap={cikisYap}
      >
        x
      </PanelCercevesi>,
    );
    expect(html).not.toContain("aria-current");
    expect(html).toMatch(/<p [^>]*>Yönetim<\/p>/);
  });
});

describe("baş harfler (AC-9, D-5)", () => {
  it.each([
    ["Abdulbaki İmsal", "Aİ"],
    ["Buğra Gedik", "BG"],
    ["ışıl su ince", "Iİ"],
    ["  Deniz  ", "D"],
    ["", ""],
  ])("%s → %s", (ad, beklenen) => {
    expect(basHarfler(ad)).toBe(beklenen);
  });
});
