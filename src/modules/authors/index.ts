// authors modülünün genel girişi (Şerit B, docs/ekip-plani.md K-10). T-0 taslağı: profil yok; içi B-51'de dolar.
export type YazarProfili = {
  kullaniciId: string;
  ad: string;
  unvan: string;
  biyografi: string;
  uzmanliklar: string[];
  sosyalBaglantilar: { tur: string; url: string }[];
  fotografMedyaId: string | null;
};

export const yazarProfili: (
  kullaniciId: string,
) => Promise<YazarProfili | null> = async () => null;
