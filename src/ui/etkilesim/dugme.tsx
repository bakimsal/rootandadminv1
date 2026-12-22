import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Simge } from "./simge";
import type { SimgeAdi } from "./simge-cizimleri";

type Gorunum = {
  tur?: keyof typeof TUR;
  boyut?: keyof typeof BOYUT;
  solSimge?: SimgeAdi;
  sagSimge?: SimgeAdi;
};

// Klavye odağı: 2 px camgöbeği halka, 2 px boşluk (Figma, "Odak görünür olmalı").
const ORTAK =
  "inline-flex shrink-0 items-center justify-center border cursor-pointer outline-offset-2 outline-accent-primary focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-35";
const YAZI = "gap-2 rounded-control text-small leading-5 font-semibold";

// Tehlike yazısı Figma'nın ilk hâlinden koyu: açık yazı kırmızıda okunmuyordu (spec 0100, D-1).
const TUR = {
  birincil:
    "border-transparent bg-accent-primary text-text-on-accent not-disabled:hover:bg-accent-hover not-disabled:active:bg-accent-pressed",
  ikincil:
    "border-border-strong text-text-primary not-disabled:hover:border-accent-primary not-disabled:hover:bg-accent-muted not-disabled:hover:text-accent-primary not-disabled:active:border-accent-primary not-disabled:active:bg-bg-elevated not-disabled:active:text-accent-primary",
  yalin:
    "border-transparent text-text-primary not-disabled:hover:bg-accent-muted not-disabled:hover:text-accent-primary not-disabled:active:bg-bg-elevated not-disabled:active:text-accent-primary",
  tehlike:
    "border-transparent bg-status-danger text-text-on-accent not-disabled:hover:bg-status-danger-hover not-disabled:active:bg-status-danger-pressed not-disabled:active:text-text-primary",
};

// İç boşluk Figma'da 12/16/24 px; 1 px'i kenarlık. Dokunmatikte en az 44 px (D-4).
const BOYUT = {
  kucuk: "h-8 px-[11px] pointer-coarse:min-h-11 pointer-coarse:min-w-11",
  orta: "h-10 px-[15px] pointer-coarse:min-h-11",
  buyuk: "h-12 px-[23px]",
};

const sinif = ({ tur = "birincil", boyut = "orta" }: Gorunum) =>
  `${ORTAK} ${YAZI} ${TUR[tur]} ${BOYUT[boyut]}`;

function Icerik({
  solSimge,
  sagSimge,
  children,
}: Gorunum & { children?: ReactNode }) {
  return (
    <>
      {solSimge && <Simge ad={solSimge} boyut={16} />}
      {children}
      {sagSimge && <Simge ad={sagSimge} boyut={16} />}
    </>
  );
}

export type DugmeProps = Gorunum & Omit<ComponentProps<"button">, "className">;

export function Dugme({
  tur,
  boyut,
  solSimge,
  sagSimge,
  children,
  type = "button",
  ...props
}: DugmeProps) {
  return (
    <button {...props} type={type} className={sinif({ tur, boyut })}>
      <Icerik solSimge={solSimge} sagSimge={sagSimge}>
        {children}
      </Icerik>
    </button>
  );
}

export type DugmeBaglantisiProps = Gorunum &
  Omit<ComponentProps<typeof Link>, "className">;

// Bir sayfaya gider: düğme görünümünde gerçek bağlantı.
export function DugmeBaglantisi({
  tur,
  boyut,
  solSimge,
  sagSimge,
  children,
  ...props
}: DugmeBaglantisiProps) {
  return (
    <Link {...props} className={sinif({ tur, boyut })}>
      <Icerik solSimge={solSimge} sagSimge={sagSimge}>
        {children}
      </Icerik>
    </Link>
  );
}

export type IkonDugmesiProps = {
  simge: SimgeAdi;
  /** Ekran okuyucunun okuduğu ad. */
  etiket: string;
  /** `kucuk`: 32 px, kenarlıklı (tablo satırı); `buyuk`: 44 px, kenarlıksız (üst çubuk). */
  boyut?: "kucuk" | "buyuk";
} & Omit<ComponentProps<"button">, "className" | "children" | "aria-label">;

export function IkonDugmesi({
  simge,
  etiket,
  boyut = "buyuk",
  type = "button",
  ...props
}: IkonDugmesiProps) {
  const kucuk = boyut === "kucuk";
  return (
    <button
      {...props}
      type={type}
      aria-label={etiket}
      className={`${ORTAK} ${
        kucuk
          ? `size-8 rounded-small pointer-coarse:size-11 ${TUR.ikincil}`
          : `size-11 rounded-control ${TUR.yalin}`
      }`}
    >
      <Simge ad={simge} boyut={kucuk ? 16 : 20} />
    </button>
  );
}
