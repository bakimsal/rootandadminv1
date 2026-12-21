import { icerikMetni, type IcerikBelgesi } from "./belge";

// Belgeyi yalnız React metni olarak basar; ham HTML hiçbir yoldan çalışmaz (SA-2, spec 0007 AC-9).
// T-0 taslağı yalnız paragrafları gösterir; tanınmayan düğüm atlanır.
export function IcerikGosterimi({ belge }: { belge: IcerikBelgesi }) {
  return belge.content
    .filter((dugum) => dugum.type === "paragraph")
    .map((dugum, sira) => (
      <p key={sira}>{icerikMetni({ type: "doc", content: [dugum] })}</p>
    ));
}
