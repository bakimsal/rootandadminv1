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
  type IcerikDugumu,
} from "../../src/editor";
import { icerikDegisti } from "../../src/lib/onbellek";
import { requireSession, type Oturum } from "../../src/modules/auth";
import { yazarProfili, type YazarProfili } from "../../src/modules/authors";
import {
  getVisibleBlogPost,
  type VisibleBlogPost,
} from "../../src/modules/content/public";
import {
  icerikSilindi,
  kullanimlariGuncelle,
  medyaGetir,
  type Medya,
} from "../../src/modules/media";
import { siteAyarlari, type SiteAyarlari } from "../../src/modules/settings";
import { siteAyarlari as siteAyarlariPublic } from "../../src/modules/settings/public";
import type { Kategori } from "../../src/modules/taxonomy";
import {
  kategoriGetir,
  yayindakiKategoriler,
} from "../../src/modules/taxonomy/public";
import { MedyaSecici } from "../../src/ui/yonetim";

vi.mock("server-only", () => ({}));

type Json = string | number | boolean | null | Json[] | { [ad: string]: Json };

// Paylaşılan tiplerin adı ve biçimi: ad değişir, dışa açılmaz ya da alan değişirse kırmızı (review M-3).
it("paylaşılan tipler", () => {
  expectTypeOf<Oturum>().toEqualTypeOf<{
    kullaniciId: string;
    eposta: string;
    ad: string;
  }>();
  expectTypeOf<IcerikBelgesi>().toEqualTypeOf<{
    type: "doc";
    content: IcerikDugumu[];
  }>();
  expectTypeOf<Omit<IcerikDugumu, "content">>().toEqualTypeOf<{
    type: string;
    text?: string;
    attrs?: Record<string, Json>;
    marks?: { type: string; attrs?: Record<string, Json> }[];
  }>();
  expectTypeOf<IcerikDugumu["content"]>().toEqualTypeOf<
    IcerikDugumu[] | undefined
  >();
  expectTypeOf<Medya>().toEqualTypeOf<{
    id: string;
    ad: string;
    url: string;
    altMetin: string;
    genislik: number;
    yukseklik: number;
    tur: string;
  }>();
  expectTypeOf<Kategori>().toEqualTypeOf<{
    id: string;
    ad: string;
    slug: string;
  }>();
  expectTypeOf<YazarProfili>().toEqualTypeOf<{
    kullaniciId: string;
    ad: string;
    unvan: string;
    biyografi: string;
    uzmanliklar: string[];
    sosyalBaglantilar: { tur: string; url: string }[];
    fotografMedyaId: string | null;
  }>();
  expectTypeOf<SiteAyarlari>().toEqualTypeOf<{
    siteAdi: string;
    aciklama: string;
    sayfaBasinaIcerik: number;
    otomatikOkumaSuresi: boolean;
  }>();
});

describe("sözleşme imzaları", () => {
  it("K-4 erişim", () => {
    expectTypeOf(requireSession).toEqualTypeOf<() => Promise<Oturum>>();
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
      (id: string) => Promise<Medya | null>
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
      (slug: string) => Promise<VisibleBlogPost | null>
    >();
    // En az bu alanlar: B-41 ve B-53 yeni alan ekleyebilir (review L-1).
    expectTypeOf<VisibleBlogPost>().toExtend<{
      id: string;
      title: string;
      slug: string;
      publishedAt: Date;
    }>();
  });

  it("K-10 yazar", () => {
    expectTypeOf(yazarProfili).toEqualTypeOf<
      (kullaniciId: string) => Promise<YazarProfili | null>
    >();
  });

  it("K-11 ayarlar", () => {
    expectTypeOf(siteAyarlari).toEqualTypeOf<() => Promise<SiteAyarlari>>();
    expectTypeOf(siteAyarlariPublic).toEqualTypeOf<
      () => Promise<SiteAyarlari>
    >();
  });

  it("K-13 giriş yardımcısı", () => {
    expectTypeOf(girisYap).toEqualTypeOf<(page: Page) => Promise<void>>();
  });
});
