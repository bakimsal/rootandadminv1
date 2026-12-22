// Ziyaretçi sayfalarının önbelleğini yeniler (Şerit B, docs/ekip-plani.md K-6).
// Yayımlama, yayından kaldırma, silme ve slug değişikliğinden sonra çağrılır (BR-2, BR-5).
// T-0 taslağı: ziyaretçi sayfaları bugün önbelleksiz, yenilenecek bir şey yok; içi B-53'te dolar.
export const icerikDegisti: (
  tur: "BLOG" | "NEWS",
  slug: string,
  eskiSlug?: string,
) => Promise<void> = async () => {};
