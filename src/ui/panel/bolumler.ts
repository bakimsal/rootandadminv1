import type { SimgeAdi } from "../etkilesim";

export type PanelBolumu = { ad: string; yol: string; simge: SimgeAdi };

// Sıra spec 0101 R-2, adresler docs/ekip-plani.md K-12.
export const PANEL_BOLUMLERI: readonly PanelBolumu[] = [
  { ad: "Gösterge Paneli", yol: "/yonetim", simge: "layout-dashboard" },
  { ad: "Bloglar", yol: "/yonetim/bloglar", simge: "file-text" },
  { ad: "Haberler", yol: "/yonetim/haberler", simge: "newspaper" },
  {
    ad: "Kategoriler & Etiketler",
    yol: "/yonetim/kategoriler",
    simge: "tags",
  },
  { ad: "Medya", yol: "/yonetim/medya", simge: "image" },
  { ad: "Yazarlar", yol: "/yonetim/yazarlar", simge: "users" },
  { ad: "Ayarlar", yol: "/yonetim/ayarlar", simge: "settings" },
];

// Alt sayfada da bölüm belirgin kalır; Gösterge Paneli bütün adreslerin başı olduğu için yalnız kendisinde.
export function aktifBolum(yol: string): PanelBolumu | undefined {
  return PANEL_BOLUMLERI.find(
    (bolum) =>
      yol === bolum.yol ||
      (bolum.yol !== "/yonetim" && yol.startsWith(`${bolum.yol}/`)),
  );
}
