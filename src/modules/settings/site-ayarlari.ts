// Site ayarlarının varsayılanları (docs/ekip-plani.md K-11). T-0 taslağı: ayarlar B-44'te veritabanından gelir.
export type SiteAyarlari = {
  siteAdi: string;
  aciklama: string;
  sayfaBasinaIcerik: number;
  otomatikOkumaSuresi: boolean;
};

export async function siteAyarlari(): Promise<SiteAyarlari> {
  return {
    siteAdi: "rootandadmin",
    aciklama:
      "Siber güvenlik, yapay zeka ve yazılım üzerine derinlemesine yazılar.",
    sayfaBasinaIcerik: 10,
    otomatikOkumaSuresi: true,
  };
}
