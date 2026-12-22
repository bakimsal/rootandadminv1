import { useId, type ComponentProps } from "react";
import { Simge } from "./simge";

type Ortak = {
  etiket: string;
  /** Etiketi ekranda gizler; ekran okuyucu yine okur. */
  etiketGizli?: boolean;
  yardim?: string;
  /** Doluysa alan hatalıdır ve yardım metninin yerine görünür. */
  hata?: string;
};
type Kendi<Oge extends "input" | "textarea" | "select"> = Omit<
  ComponentProps<Oge>,
  "className" | "aria-invalid"
>;

export type FormAlaniProps = Ortak &
  (
    | ({ tur: "metin" } & Kendi<"input">)
    | ({ tur: "arama" } & Omit<Kendi<"input">, "type">)
    | ({ tur: "cok-satirli" } & Kendi<"textarea">)
    | ({ tur: "secim" } & Kendi<"select">)
    // `metin`: kutunun yanındaki cümle; yoksa etiketin kendisi kutunun yanında durur.
    | ({ tur: "onay"; metin?: string } & Omit<Kendi<"input">, "type">)
  );

// Soluk ipucu yazısı üzerine gelme zemininde 4,5:1'in altına düşer; orada bir ton açılır.
const KONTROL =
  "peer w-full rounded-control border bg-bg-base text-small text-text-primary outline-hidden placeholder:text-text-muted not-disabled:hover:bg-accent-muted not-disabled:hover:placeholder:text-text-secondary focus:border-accent-primary focus:shadow-[0_0_8px_var(--color-accent-muted)] disabled:cursor-not-allowed disabled:bg-bg-elevated disabled:text-text-muted";
const KUTU =
  "peer size-5 appearance-none rounded-small border bg-bg-base outline-offset-2 outline-accent-primary focus-visible:outline-2 not-disabled:hover:bg-accent-muted checked:border-accent-primary checked:bg-accent-primary not-disabled:checked:hover:bg-accent-hover disabled:cursor-not-allowed disabled:border-border-strong disabled:bg-bg-elevated";

export function FormAlani(props: FormAlaniProps) {
  const uretilen = useId();
  const id = props.id ?? uretilen;
  const aciklamaId = `${id}-aciklama`;
  const { etiket, etiketGizli, yardim, hata, disabled } = props;
  const aciklama = hata || yardim;
  const yanda = props.tur === "onay" && !props.metin;

  return (
    <div className="flex w-full flex-col gap-2">
      {!yanda && (
        <label
          htmlFor={id}
          className={
            etiketGizli
              ? "sr-only"
              : `self-start text-small font-medium ${disabled ? "text-text-muted" : "text-text-primary"}`
          }
        >
          {etiket}
        </label>
      )}
      <Kontrol
        {...props}
        id={id}
        aria-invalid={hata ? true : undefined}
        aria-describedby={
          [aciklama && aciklamaId, props["aria-describedby"]]
            .filter(Boolean)
            .join(" ") || undefined
        }
      />
      {aciklama && (
        <p
          id={aciklamaId}
          className={`text-caption leading-[18px] font-normal tracking-normal ${hata ? "text-status-danger" : "text-text-muted"}`}
        >
          {aciklama}
        </p>
      )}
    </div>
  );
}

function Kontrol(
  props: FormAlaniProps & {
    id: string;
    "aria-invalid"?: true;
    "aria-describedby"?: string;
  },
) {
  const kenarlik = props.hata ? "border-status-danger" : "border-border-strong";

  switch (props.tur) {
    case "metin": {
      const oge = ogeOzellikleri(props);
      return (
        <span className="relative block">
          <input
            {...oge}
            className={`${KONTROL} ${kenarlik} h-11 pl-[11px] ${props.hata ? "pr-9" : "pr-[11px]"}`}
          />
          {props.hata && (
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-status-danger">
              <Simge ad="alert-triangle" boyut={16} />
            </span>
          )}
        </span>
      );
    }
    case "arama": {
      const oge = ogeOzellikleri(props);
      return (
        <span className="relative block">
          <input
            {...oge}
            type="search"
            className={`${KONTROL} ${kenarlik} h-11 appearance-none pr-[11px] pl-10 [&::-webkit-search-cancel-button]:hidden`}
          />
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-text-muted peer-focus:text-accent-primary">
            <Simge ad="search" />
          </span>
        </span>
      );
    }
    case "cok-satirli": {
      const oge = ogeOzellikleri(props);
      return (
        <textarea
          {...oge}
          className={`${KONTROL} ${kenarlik} block min-h-[110px] resize-y p-[11px]`}
        />
      );
    }
    case "secim": {
      const oge = ogeOzellikleri(props);
      return (
        <span className="relative block">
          <select
            {...oge}
            className={`${KONTROL} ${kenarlik} h-11 appearance-none pr-10 pl-[11px] *:bg-bg-elevated *:text-text-primary has-[option[value='']:checked]:text-text-muted not-disabled:hover:has-[option[value='']:checked]:text-text-secondary`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-text-secondary peer-disabled:text-text-muted">
            <Simge ad="chevron-down" />
          </span>
        </span>
      );
    }
    case "onay": {
      const oge = ogeOzellikleri(props);
      return (
        <label
          className={`flex min-h-11 items-center gap-3 pointer-coarse:min-w-11 text-small ${props.disabled ? "text-text-muted" : "text-text-secondary"}`}
        >
          <span className="relative flex shrink-0">
            <input {...oge} type="checkbox" className={`${KUTU} ${kenarlik}`} />
            <span className="pointer-events-none absolute inset-0 hidden items-center justify-center text-text-on-accent peer-checked:flex peer-disabled:text-text-muted">
              <Simge ad="check" boyut={14} />
            </span>
          </span>
          {props.metin ||
            (props.etiketGizli ? (
              <span className="sr-only">{props.etiket}</span>
            ) : (
              props.etiket
            ))}
        </label>
      );
    }
  }
}

// Bileşene ait olanları ayıklar; kalanı HTML öğesinin kendi özellikleridir.
const BILESENIN = ["tur", "etiket", "etiketGizli", "yardim", "hata", "metin"];

function ogeOzellikleri<P extends Ortak & { tur: string; metin?: string }>(
  props: P,
) {
  return Object.fromEntries(
    Object.entries(props).filter(([ad]) => !BILESENIN.includes(ad)),
  ) as Omit<P, keyof Ortak | "tur" | "metin">;
}
