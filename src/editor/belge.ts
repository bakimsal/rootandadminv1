// İçerik belgesi (Şerit B, docs/ekip-plani.md K-5): JSON olarak saklanır, HTML saklanmaz (docs/security.md).
// Düğüm biçimi bilerek geniştir; editör kütüphanesi (B-15) B-50'de seçilir.
// Bütün değerler JSON'dur; belge veritabanının JSON alanına dönüşümsüz yazılır (review L-2).
type JsonDeger =
  string | number | boolean | null | JsonDeger[] | { [ad: string]: JsonDeger };

export type IcerikDugumu = {
  type: string;
  text?: string;
  attrs?: Record<string, JsonDeger>;
  // Metin biçimleri (kalın, bağlantı…); gösterimi B-50'de gelir.
  marks?: { type: string; attrs?: Record<string, JsonDeger> }[];
  content?: IcerikDugumu[];
};

export type IcerikBelgesi = { type: "doc"; content: IcerikDugumu[] };

export function bosBelge(): IcerikBelgesi {
  return { type: "doc", content: [] };
}

function dugumMetni(dugum: IcerikDugumu): string {
  return dugum.text ?? (dugum.content ?? []).map(dugumMetni).join("");
}

// Okuma süresi için düz metin (BR-4); her blok bir satır.
export function icerikMetni(belge: IcerikBelgesi): string {
  return belge.content.map(dugumMetni).join("\n");
}
