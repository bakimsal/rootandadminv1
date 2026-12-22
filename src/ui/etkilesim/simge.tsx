import { SIMGE_CIZIMLERI, type SimgeAdi } from "./simge-cizimleri";

export type SimgeProps = {
  ad: SimgeAdi;
  /** Kenar uzunluğu, px. */
  boyut?: number;
  /** Yalnız simge tek başına anlam taşıyorsa; yazının yanındaki simge okunmaz. */
  etiket?: string;
};

// Rengini çevresindeki metinden alır; çizgi her boyutta 1,5 px (Figma).
export function Simge({ ad, boyut = 20, etiket }: SimgeProps) {
  return (
    <svg
      width={boyut}
      height={boyut}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      className="shrink-0"
      {...(etiket
        ? { role: "img", "aria-label": etiket }
        : { "aria-hidden": true })}
    >
      <path d={SIMGE_CIZIMLERI[ad]} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
