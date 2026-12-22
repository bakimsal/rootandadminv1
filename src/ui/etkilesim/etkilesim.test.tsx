// Çizilen HTML ve tip kuralları (spec 0100). Görünüm, klavye ve fare: e2e/tasarim.spec.ts.
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Dugme,
  DugmeBaglantisi,
  Etiket,
  Filtre,
  FormAlani,
  IkonDugmesi,
  Logo,
  Simge,
  type SimgeAdi,
} from "./index";
import { SIMGE_CIZIMLERI } from "./simge-cizimleri";

const html = (oge: ReactElement) => renderToStaticMarkup(oge);

describe("simge ve logo (AC-8)", () => {
  // Liste spec 0100 D-3'ten; koddan türetilmez ki eksik ya da fazla simge yakalansın.
  const D3 =
    "search, menu, x, clock, calendar, user, mail, map-pin, github, linkedin, pencil, trash, plus, upload, eye, log-out, chevron-right, arrow-right, copy, check, alert-triangle, chevron-down, chevron-left, chevron-up, layout-dashboard, file-text, newspaper, tags, image, users, settings, bell, trending-up, calendar-check, file-plus-2, info, circle-alert, shield-check, brain-circuit, code-xml, shield".split(
      ", ",
    );

  it("D-3'teki 41 simgenin hepsi var, fazlası yok ve her birinin çizimi ayrı", () => {
    expect(D3).toHaveLength(41);
    expect(Object.keys(SIMGE_CIZIMLERI).sort()).toEqual([...D3].sort());
    for (const ad of D3) {
      const cizim = SIMGE_CIZIMLERI[ad as SimgeAdi];
      expect(html(<Simge ad={ad as SimgeAdi} />), ad).toContain(`d="${cizim}"`);
    }
    expect(new Set(Object.values(SIMGE_CIZIMLERI)).size).toBe(41);
  });

  it("çizimler 20 × 20 alanın içinde kalır", () => {
    for (const [ad, cizim] of Object.entries(SIMGE_CIZIMLERI)) {
      for (const sayi of cizim.match(/-?\d+(\.\d+)?/g)!.map(Number)) {
        expect(sayi, ad).toBeGreaterThanOrEqual(0);
        expect(sayi, ad).toBeLessThanOrEqual(20);
      }
    }
  });

  it("boyut uygulanır; adsız simge okunmaz, adlı simge adıyla okunur", () => {
    const adsiz = html(<Simge ad="search" boyut={16} />);
    expect(adsiz).toContain('width="16" height="16"');
    expect(adsiz).toContain('aria-hidden="true"');

    const adli = html(<Simge ad="search" etiket="Ara" />);
    expect(adli).toContain('role="img" aria-label="Ara"');
    expect(adli).not.toContain("aria-hidden");
  });

  it("listede olmayan ad tip hatasıdır", () => {
    // @ts-expect-error bilinmeyen simge
    expect(html(<Simge ad="yok-boyle-simge" />)).toContain("<svg");
  });

  it("logonun iki biçimi de rootandadmin adıyla okunur", () => {
    for (const bicim of ["yatay", "simge"] as const) {
      expect(html(<Logo bicim={bicim} />)).toContain(
        'role="img" aria-label="rootandadmin"',
      );
    }
    expect(html(<Logo />).replace(/<[^>]*>/g, "")).toBe("&gt;_rootandadmin");
  });
});

describe("düğme (AC-1, AC-2, AC-4)", () => {
  it("istenmedikçe formu göndermez", () => {
    expect(html(<Dugme>Devam et</Dugme>)).toContain('type="button"');
    expect(html(<Dugme type="submit">Kaydet</Dugme>)).toContain(
      'type="submit"',
    );
    expect(html(<IkonDugmesi simge="x" etiket="Kapat" />)).toContain(
      'type="button"',
    );
  });

  it("sol ve sağ simge yazının iki yanında", () => {
    const cizim = html(
      <Dugme solSimge="plus" sagSimge="arrow-right">
        Yeni
      </Dugme>,
    );
    expect(cizim).toMatch(
      new RegExp(
        `${SIMGE_CIZIMLERI.plus}.*Yeni.*${SIMGE_CIZIMLERI["arrow-right"]}`,
      ),
    );
  });

  it("bağlantı biçimi gerçek bir bağlantı ve düğmeyle aynı görünümde", () => {
    const sinif = (cizim: string) => /class="([^"]*)"/.exec(cizim)![1];
    const baglanti = html(
      <DugmeBaglantisi href="/blog" tur="ikincil" boyut="buyuk">
        Yazıları keşfet
      </DugmeBaglantisi>,
    );
    expect(baglanti).toMatch(/^<a [^>]*href="\/blog"/);
    expect(sinif(baglanti)).toBe(
      sinif(
        html(
          <Dugme tur="ikincil" boyut="buyuk">
            x
          </Dugme>,
        ),
      ),
    );
  });

  it("ikon düğmesi adıyla okunur; adsız kullanım tip hatasıdır", () => {
    expect(html(<IkonDugmesi simge="menu" etiket="Menüyü aç" />)).toContain(
      'aria-label="Menüyü aç"',
    );
    // @ts-expect-error etiket zorunlu
    expect(html(<IkonDugmesi simge="menu" />)).not.toContain("aria-label");
  });
});

describe("form alanı (AC-5, AC-6)", () => {
  const alanlar = {
    metin: <FormAlani tur="metin" etiket="Ad" etiketGizli yardim="Y" />,
    arama: <FormAlani tur="arama" etiket="Ad" etiketGizli yardim="Y" />,
    "cok-satirli": (
      <FormAlani tur="cok-satirli" etiket="Ad" etiketGizli yardim="Y" />
    ),
    secim: <FormAlani tur="secim" etiket="Ad" etiketGizli yardim="Y" />,
    onay: <FormAlani tur="onay" etiket="Ad" metin="M" etiketGizli yardim="Y" />,
  };

  it.each(Object.entries(alanlar))(
    "%s: gizli etiket HTML'de kalır ve alana bağlıdır",
    (_tur, alan) => {
      const cizim = html(alan);
      const id = /<(?:input|textarea|select)[^>]* id="([^"]+)"/.exec(cizim)![1];
      expect(cizim).toContain(`<label for="${id}" class="sr-only">Ad</label>`);
      expect(cizim).toContain(`aria-describedby="${id}-aciklama"`);
      expect(cizim).toContain(`id="${id}-aciklama"`);
      expect(cizim).not.toContain("aria-invalid");
    },
  );

  it("bileşenin kendi özellikleri HTML öğesine sızmaz, öğeninkiler geçer", () => {
    const cizim = html(
      <FormAlani
        tur="metin"
        etiket="E-posta"
        etiketGizli
        hata="Geçersiz"
        name="eposta"
        type="email"
        autoComplete="email"
        required
      />,
    );
    const input = /<input[^>]*>/.exec(cizim)![0];
    for (const ad of ["tur=", "etiket", "hata=", "yardim="]) {
      expect(input).not.toContain(ad);
    }
    expect(input).toContain('name="eposta"');
    expect(input).toContain('type="email"');
    expect(input).toContain('required=""');
    expect(input).toContain('aria-invalid="true"');
  });

  it("yanında cümle olmayan onay kutusunda da etiket gizlenir (review M-1)", () => {
    const gizli = html(
      <FormAlani tur="onay" etiket="Satırı seç" etiketGizli />,
    );
    expect(gizli).toContain('<span class="sr-only">Satırı seç</span>');
    const acik = html(<FormAlani tur="onay" etiket="Beni hatırla" />);
    expect(acik).toContain("Beni hatırla");
    expect(acik).not.toContain("sr-only");
  });

  it("çağıranın açıklaması alanın kendi açıklamasıyla birleşir (review L-2)", () => {
    const aciklama = (alan: ReactElement) =>
      /aria-describedby="([^"]*)"/.exec(html(alan))![1];
    expect(
      aciklama(
        <FormAlani
          tur="cok-satirli"
          id="mesaj"
          etiket="Mesaj"
          yardim="En fazla 500 karakter."
          aria-describedby="sayac"
        />,
      ),
    ).toBe("mesaj-aciklama sayac");
    expect(
      aciklama(<FormAlani tur="metin" etiket="Ad" aria-describedby="sayac" />),
    ).toBe("sayac");
  });

  it("boş hata metni alanı hatalı yapmaz", () => {
    const cizim = html(<FormAlani tur="metin" etiket="Ad" hata="" />);
    expect(cizim).not.toContain("aria-invalid");
    expect(cizim).not.toContain("aria-describedby");
  });
});

describe("etiket ve filtre (AC-7)", () => {
  it("kategori etiketi düz metindir", () => {
    expect(html(<Etiket>Siber Güvenlik</Etiket>)).toMatch(/^<span [^>]*>/);
  });

  it("filtre seçili olup olmadığını bildirir ve form göndermez", () => {
    expect(html(<Filtre secili>Tümü</Filtre>)).toContain(
      'type="button" aria-pressed="true"',
    );
    expect(html(<Filtre secili={false}>Yapay Zekâ</Filtre>)).toContain(
      'aria-pressed="false"',
    );
  });

  it("filtrenin devre dışı hâli yok: tip hatasıdır (review L-1)", () => {
    // @ts-expect-error tasarımda devre dışı filtre yok
    expect(html(<Filtre secili={false} disabled />)).toContain("<button");
  });
});
