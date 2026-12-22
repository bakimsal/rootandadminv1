"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Dugme, Simge } from "../etkilesim";

// Sayfaları B-42'de gelir (spec 0101, D-8).
const SECENEKLER = [
  { ad: "Yeni Blog", yol: "/yonetim/bloglar/yeni", simge: "file-text" },
  { ad: "Yeni Haber", yol: "/yonetim/haberler/yeni", simge: "newspaper" },
] as const;

export function YeniIcerik() {
  const [acik, setAcik] = useState(false);
  const kapRef = useRef<HTMLDivElement>(null);
  const dugmeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!acik) return;
    const disariTiklama = (olay: PointerEvent) => {
      if (!kapRef.current?.contains(olay.target as Node)) setAcik(false);
    };
    const esc = (olay: KeyboardEvent) => {
      if (olay.key !== "Escape") return;
      setAcik(false);
      dugmeRef.current?.focus();
    };
    // Tarayıcının geri ve ileri hareketi; adresin yalnız `?…` kısmı değişse de.
    const geri = () => {
      const odakIcinde = kapRef.current?.contains(document.activeElement);
      setAcik(false);
      if (odakIcinde) dugmeRef.current?.focus();
    };
    document.addEventListener("pointerdown", disariTiklama);
    document.addEventListener("keydown", esc);
    window.addEventListener("popstate", geri);
    return () => {
      document.removeEventListener("pointerdown", disariTiklama);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("popstate", geri);
    };
  }, [acik]);

  return (
    <div
      ref={kapRef}
      className="relative"
      onBlur={(olay) => {
        // Klavyeyle menüden çıkınca kapanır; pencere odağı kaybedince (null) kapanmaz.
        const yeni = olay.relatedTarget;
        if (yeni && !olay.currentTarget.contains(yeni)) setAcik(false);
      }}
    >
      <Dugme
        ref={dugmeRef}
        aria-expanded={acik}
        onClick={() => setAcik((onceki) => !onceki)}
      >
        + Yeni İçerik
      </Dugme>
      {acik && (
        <ul className="absolute top-full right-0 z-20 mt-2.5 flex w-[224px] flex-col gap-1 rounded-control border border-border-strong bg-bg-elevated p-1.5 shadow-[0_8px_24px_color-mix(in_srgb,var(--color-bg-base)_25%,transparent)]">
          {SECENEKLER.map(({ ad, yol, simge }) => (
            <li key={yol}>
              <Link
                href={yol}
                prefetch={false}
                onClick={() => {
                  setAcik(false);
                  dugmeRef.current?.focus();
                }}
                className="flex h-11 items-center gap-3 rounded-small px-3 text-small text-text-primary outline-accent-primary hover:bg-accent-muted focus-visible:outline-2 active:bg-bg-surface"
              >
                <span className="text-accent-primary">
                  <Simge ad={simge} />
                </span>
                {ad}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
