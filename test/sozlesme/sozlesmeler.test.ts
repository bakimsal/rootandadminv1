// Şeritler arası sözleşmeler (docs/ekip-plani.md K-4…K-11, K-13; spec 0007 AC-6).
// Tipler burada bilerek açık açık yazılır: bir imza değişirse `npm run typecheck` kırmızı olur.
// Bu dosya yalnız sözleşme değişikliğiyle (ortak PR) değişir. Taslakların değer testleri, sahibi modülü
// doldurunca kendi testleriyle değiştireceği için sahibinin dosyasındadır.
import type { ComponentProps, ReactNode } from "react";
import type { Page } from "@playwright/test";
import { describe, expectTypeOf, it, vi } from "vitest";
import { girisYap } from "../../e2e/yardimci/giris";
import {
  bosBelge,
  IcerikEditoru,
  IcerikGosterimi,
  icerikMetni,
  type IcerikBelgesi,
} from "../../src/editor";
import { icerikDegisti } from "../../src/lib/onbellek";
import { requireSession } from "../../src/modules/auth";
import { yazarProfili } from "../../src/modules/authors";
import { getVisibleBlogPost } from "../../src/modules/content/public";
import {
  icerikSilindi,
  kullanimlariGuncelle,
  medyaGetir,
} from "../../src/modules/media";
import { siteAyarlari } from "../../src/modules/settings";
import { siteAyarlari as siteAyarlariPublic } from "../../src/modules/settings/public";
import {
  kategoriGetir,
  yayindakiKategoriler,
} from "../../src/modules/taxonomy/public";
import { MedyaSecici } from "../../src/ui/yonetim";

vi.mock("server-only", () => ({}));

type Kategori = { id: string; ad: string; slug: string };
type Ayarlar = {
  siteAdi: string;
  aciklama: string;
  sayfaBasinaIcerik: number;
  otomatikOkumaSuresi: boolean;
};

describe("sözleşme imzaları", () => {
  it("K-4 erişim", () => {
    expectTypeOf(requireSession).toEqualTypeOf<
      () => Promise<{ kullaniciId: string; eposta: string; ad: string }>
    >();
  });

  it("K-5 editör", () => {
    expectTypeOf(bosBelge).toEqualTypeOf<() => IcerikBelgesi>();
    expectTypeOf(icerikMetni).toEqualTypeOf<(belge: IcerikBelgesi) => string>();
    expectTypeOf<ComponentProps<typeof IcerikEditoru>>().toEqualTypeOf<{
      deger: IcerikBelgesi;
      degisince: (belge: IcerikBelgesi) => void;
      etiket: string;
    }>();
    expectTypeOf<ComponentProps<typeof IcerikGosterimi>>().toEqualTypeOf<{
      belge: IcerikBelgesi;
    }>();
    expectTypeOf(IcerikGosterimi).returns.toExtend<ReactNode>();
  });

  it("K-6 önbellek", () => {
    expectTypeOf(icerikDegisti).toEqualTypeOf<
      (tur: "BLOG" | "NEWS", slug: string, eskiSlug?: string) => Promise<void>
    >();
  });

  it("K-7 medya", () => {
    expectTypeOf(medyaGetir).toEqualTypeOf<
      (id: string) => Promise<{
        id: string;
        ad: string;
        url: string;
        altMetin: string;
        genislik: number;
        yukseklik: number;
        tur: string;
      } | null>
    >();
    expectTypeOf(kullanimlariGuncelle).toEqualTypeOf<
      (icerikId: string, medyaIdleri: string[]) => Promise<void>
    >();
    expectTypeOf(icerikSilindi).toEqualTypeOf<
      (icerikId: string) => Promise<void>
    >();
    expectTypeOf<ComponentProps<typeof MedyaSecici>>().toEqualTypeOf<{
      deger: string | null;
      degisince: (medyaId: string | null) => void;
    }>();
  });

  it("K-8 kategoriler", () => {
    expectTypeOf(yayindakiKategoriler).toEqualTypeOf<
      () => Promise<Kategori[]>
    >();
    expectTypeOf(kategoriGetir).toEqualTypeOf<
      (slug: string) => Promise<Kategori | null>
    >();
  });

  it("K-9 ziyaretçi içeriği", () => {
    expectTypeOf(getVisibleBlogPost).toEqualTypeOf<
      (slug: string) => Promise<{
        id: string;
        title: string;
        slug: string;
        publishedAt: Date;
      } | null>
    >();
  });

  it("K-10 yazar", () => {
    expectTypeOf(yazarProfili).toEqualTypeOf<
      (kullaniciId: string) => Promise<{
        kullaniciId: string;
        ad: string;
        unvan: string;
        biyografi: string;
        uzmanliklar: string[];
        sosyalBaglantilar: { tur: string; url: string }[];
        fotografMedyaId: string | null;
      } | null>
    >();
  });

  it("K-11 ayarlar", () => {
    expectTypeOf(siteAyarlari).toEqualTypeOf<() => Promise<Ayarlar>>();
    expectTypeOf(siteAyarlariPublic).toEqualTypeOf<() => Promise<Ayarlar>>();
  });

  it("K-13 giriş yardımcısı", () => {
    expectTypeOf(girisYap).toEqualTypeOf<(page: Page) => Promise<void>>();
  });
});
