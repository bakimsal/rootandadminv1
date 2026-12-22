"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Dugme } from "../etkilesim";
import { PanelCercevesi } from "./panel-cercevesi.client";

// Yalnız bileşen sayfası için (spec 0101, R-7): çerçeveyi gerçek paneldeki koşullarda, sayfanın tamamında açar.
// Adres: #panel=/yonetim/bloglar&ad=Ad Soyad. Paneli açmaz; oturum ve veri yoktur.
const dinle = (degisince: () => void) => {
  window.addEventListener("hashchange", degisince);
  return () => window.removeEventListener("hashchange", degisince);
};

// Örnekte oturum yok; hata hâli görülsün diye çıkış hep başarısız olur (spec 0102).
const cikisYap = () => Promise.reject(new Error("örnek"));

export function PanelOrnegi() {
  const adres = useSyncExternalStore(
    dinle,
    () => window.location.hash.slice(1),
    () => "",
  );
  const kapRef = useRef<HTMLDivElement>(null);
  const secim = new URLSearchParams(adres);
  const yol = secim.get("panel");
  const acik = yol !== null;
  const git = (yeni: string) => {
    secim.set("panel", yeni);
    window.location.hash = secim.toString();
  };

  useEffect(() => {
    const sayfa = kapRef.current?.closest("main");
    if (!acik || !sayfa) return;
    sayfa.hidden = true;
    window.scrollTo(0, 0);
    return () => {
      sayfa.hidden = false;
    };
  }, [acik]);

  return (
    <div ref={kapRef}>
      <Dugme onClick={() => git("/yonetim")}>Tam ekran dene</Dugme>
      {acik &&
        createPortal(
          <div
            onClickCapture={(olay) => {
              const baglanti = (olay.target as Element).closest("a");
              const hedef = baglanti?.getAttribute("href");
              if (!hedef?.startsWith("/yonetim")) return;
              olay.preventDefault();
              git(hedef);
            }}
          >
            <PanelCercevesi
              yol={yol}
              kullanici={{ ad: secim.get("ad") ?? "Örnek Yazar" }}
              cikisYap={cikisYap}
            >
              <main className="flex flex-col gap-6 p-4 lg:p-7">
                <h1 className="text-h3">Örnek sayfa</h1>
                <p className="text-body text-text-secondary">
                  Çerçevenin denendiği yer: {yol}
                </p>
                <div>
                  <Dugme
                    tur="ikincil"
                    onClick={() => {
                      window.location.hash = "";
                    }}
                  >
                    Örneği kapat
                  </Dugme>
                </div>
                {Array.from({ length: 30 }, (_, sira) => (
                  <p key={sira} className="text-small text-text-secondary">
                    Sayfa kayınca menü ve üst çubuk yerinde kalır. ({sira + 1})
                  </p>
                ))}
              </main>
            </PanelCercevesi>
          </div>,
          document.body,
        )}
    </div>
  );
}
