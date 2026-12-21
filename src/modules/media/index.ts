// media modülünün genel girişi (Şerit B, docs/ekip-plani.md K-7). T-0 taslağı: medya yok; içi B-46'da dolar.
export type Medya = {
  id: string;
  ad: string;
  url: string;
  altMetin: string;
  genislik: number;
  yukseklik: number;
  tur: string;
};

export const medyaGetir: (id: string) => Promise<Medya | null> = async () =>
  null;

// İçerik kaydedilince o içeriğin kullandığı medyaların tam listesiyle çağrılır (BR-7).
export const kullanimlariGuncelle: (
  icerikId: string,
  medyaIdleri: string[],
) => Promise<void> = async () => {};

export const icerikSilindi: (
  icerikId: string,
) => Promise<void> = async () => {};
