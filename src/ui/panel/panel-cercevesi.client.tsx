"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IkonDugmesi, Logo, Simge } from "../etkilesim";
import { basHarfler } from "./bas-harfler";
import { aktifBolum, PANEL_BOLUMLERI, type PanelBolumu } from "./bolumler";
import { YeniIcerik } from "./yeni-icerik.client";

// Tarayıcıya oturumdan yalnız ad gelir (spec 0101, SA-1).
export type PanelKullanicisi = { ad: string };
// Oturumu kapatıp sayfadan ayrılır; olmazsa hata fırlatır.
export type CikisYap = () => Promise<void>;

type Props = {
  yol: string;
  kullanici: PanelKullanicisi;
  cikisYap: CikisYap;
  children: ReactNode;
};

const GENIS = "(min-width: 1024px)"; // Tailwind `lg`; D-6.

// Sayfa kendi <main>'ini ve tek ana başlığını yazar; üst çubuktaki ad başlık değildir (D-7).
export function PanelCercevesi({ yol, kullanici, cikisYap, children }: Props) {
  const aktif = aktifBolum(yol);
  const icerikRef = useRef<HTMLDivElement>(null);

  return (
    <div data-panel className="min-h-dvh lg:flex">
      <a
        href="#panel-icerik"
        onClick={(olay) => {
          olay.preventDefault();
          icerikRef.current?.focus();
        }}
        className="fixed top-2.5 left-4 z-30 flex h-11 -translate-y-20 items-center rounded-control bg-accent-primary px-4 text-small font-semibold text-text-on-accent outline-offset-2 outline-accent-primary focus:translate-y-0 focus-visible:outline-2"
      >
        İçeriğe geç
      </a>

      <aside className="sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col gap-7 overflow-y-auto border-r border-border-default bg-bg-surface px-4 pt-[22px] pb-5 lg:flex">
        <div className="flex flex-col gap-2 pl-2">
          <Logo yukseklik={33.6} />
          <p className="font-mono text-[10px] leading-[13px] tracking-[0.1em] text-text-muted">
            YÖNETİM ALANI
          </p>
        </div>
        <Gezinme aktif={aktif} />
        <div className="mt-auto">
          <OturumKutusu kullanici={kullanici} cikisYap={cikisYap} />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-2.5 border-b border-border-default bg-bg-surface px-3 lg:gap-4 lg:px-7">
          <div className="lg:hidden">
            <Cekmece aktif={aktif} kullanici={kullanici} cikisYap={cikisYap} />
          </div>
          <p className="min-w-0 flex-1 truncate text-body lg:font-semibold">
            {aktif?.ad ?? "Yönetim"}
          </p>
          <div className="hidden lg:block">
            <YeniIcerik />
          </div>
        </header>
        <div
          ref={icerikRef}
          id="panel-icerik"
          tabIndex={-1}
          // Odaklanan öğe yapışkan üst çubuğun (64 px) altında kalmasın; 8 px odak halkası için (WCAG 2.4.11).
          // Pay yalnız içerikte: <html>'e scroll-padding verilirse çekmece açılırken arkadaki sayfa sıçrar.
          // `:where` özgüllüğü sıfırdır: sayfa kendi `scroll-mt-*` sınıfıyla değiştirebilir.
          className="scroll-mt-18 outline-none [:where(&_*)]:scroll-mt-18"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function Gezinme({
  aktif,
  secilince,
}: {
  aktif: PanelBolumu | undefined;
  secilince?: () => void;
}) {
  return (
    <nav aria-label="Yönetim menüsü">
      <ul className="flex flex-col gap-2.5 lg:gap-1.5">
        {PANEL_BOLUMLERI.map((bolum) => {
          const burada = bolum === aktif;
          return (
            <li key={bolum.yol}>
              <Link
                href={bolum.yol}
                // Oturum isteyen ve henüz olmayan sayfalara arka planda istek gitmesin.
                prefetch={false}
                aria-current={burada ? "page" : undefined}
                onClick={secilince}
                className={`flex h-12 items-center gap-2.5 rounded-[8px] px-3 text-small outline-offset-2 outline-accent-primary hover:bg-accent-muted hover:text-accent-primary focus-visible:outline-2 active:bg-bg-elevated active:text-accent-primary lg:h-11 ${
                  burada
                    ? "bg-accent-muted font-semibold text-accent-primary"
                    : "text-text-secondary"
                }`}
              >
                <Simge ad={bolum.simge} />
                {bolum.ad}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function OturumKutusu({
  kullanici,
  cikisYap,
}: {
  kullanici: PanelKullanicisi;
  cikisYap: CikisYap;
}) {
  const [cikis, setCikis] = useState<"hazir" | "suruyor" | "hata">("hazir");
  const suruyor = cikis === "suruyor";

  async function cik() {
    if (suruyor) return;
    setCikis("suruyor");
    try {
      await cikisYap();
    } catch {
      setCikis("hata");
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border-default pt-3 lg:gap-[18px] lg:pt-[18px]">
      <div className="flex items-center gap-2.5 px-2">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-muted text-small font-semibold text-accent-primary"
        >
          {basHarfler(kullanici.ad)}
        </span>
        <div className="min-w-0">
          <p
            title={kullanici.ad}
            className="truncate text-small leading-[17px] font-medium"
          >
            {kullanici.ad}
          </p>
          <p className="mt-0.5 text-caption leading-[15px] font-normal tracking-normal text-text-muted">
            Yönetici
          </p>
        </div>
      </div>
      {/* `disabled` değil: hata olursa klavye odağı düğmede kalır (spec 0102, AC-9). */}
      <button
        type="button"
        onClick={cik}
        aria-disabled={suruyor}
        className="flex min-h-6 cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-35 items-center gap-2.5 self-start rounded-small px-3 text-small text-text-secondary outline-offset-2 outline-accent-primary hover:text-accent-primary focus-visible:outline-2 pointer-coarse:min-h-11"
      >
        <Simge ad="log-out" />
        Çıkış Yap
      </button>
      {cikis === "hata" && (
        <p role="alert" className="px-3 text-small text-status-danger">
          Çıkış yapılamadı. Tekrar dene.
        </p>
      )}
    </div>
  );
}

// Dar ekran menüsü. Odak tuzağı ve Esc tarayıcının <dialog>'undan gelir.
function Cekmece({
  aktif,
  kullanici,
  cikisYap,
}: {
  aktif: PanelBolumu | undefined;
  kullanici: PanelKullanicisi;
  cikisYap: CikisYap;
}) {
  const [acik, setAcik] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dugmeRef = useRef<HTMLButtonElement>(null);
  const kapat = () => dialogRef.current?.close();

  useEffect(() => {
    if (!acik) return;
    // <dialog> arkadaki sayfanın kaymasını durdurmaz.
    const kok = document.documentElement;
    const onceki = kok.style.overflow;
    kok.style.overflow = "hidden";
    // Ekran genişleyince menü zaten solda; açık çekmece sayfayı kilitli bırakırdı.
    const genis = window.matchMedia(GENIS);
    genis.addEventListener("change", kapat);
    // Tarayıcının geri ve ileri hareketi; adresin yalnız `?…` kısmı değişse de.
    window.addEventListener("popstate", kapat);
    return () => {
      kok.style.overflow = onceki;
      genis.removeEventListener("change", kapat);
      window.removeEventListener("popstate", kapat);
    };
  }, [acik]);

  return (
    <>
      <IkonDugmesi
        ref={dugmeRef}
        simge="menu"
        etiket="Yönetim menüsünü aç"
        aria-haspopup="dialog"
        onClick={() => {
          dialogRef.current?.showModal();
          setAcik(true);
        }}
      />
      <dialog
        ref={dialogRef}
        aria-label="Menü"
        onClose={() => {
          setAcik(false);
          dugmeRef.current?.focus();
        }}
        onClick={(olay) => {
          // İçerik diyaloğun tamamını kaplar; diyaloğun kendisine gelen tıklama perdeyedir.
          if (olay.target === olay.currentTarget) kapat();
        }}
        className="m-0 h-dvh max-h-none w-[300px] max-w-[calc(100vw-44px)] overflow-y-auto bg-bg-surface text-text-primary backdrop:bg-bg-base/66"
      >
        <div className="flex min-h-full flex-col gap-2.5 p-4">
          <div className="flex h-16 shrink-0 items-center justify-between">
            <Logo yukseklik={31.2} />
            <IkonDugmesi
              simge="x"
              etiket="Yönetim menüsünü kapat"
              onClick={kapat}
            />
          </div>
          <Gezinme aktif={aktif} secilince={kapat} />
          <OturumKutusu kullanici={kullanici} cikisYap={cikisYap} />
        </div>
      </dialog>
    </>
  );
}
