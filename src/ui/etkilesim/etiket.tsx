import type { ComponentProps, ReactNode } from "react";

const HAP =
  "inline-flex h-7 items-center rounded-full border px-[11px] font-mono text-caption tracking-normal whitespace-nowrap";

/** İçeriği tanımlayan kategori etiketi; tıklanmaz. */
export function Etiket({ children }: { children: ReactNode }) {
  return (
    <span
      className={`${HAP} border-transparent bg-accent-muted text-accent-primary`}
    >
      {children}
    </span>
  );
}

export type FiltreProps = { secili: boolean } & Omit<
  ComponentProps<"button">,
  "className" | "type" | "aria-pressed" | "disabled"
>;

// Dokunmatikte görünen boy 28 px kalır, dokunma alanı 44 px olur (spec 0100, D-4).
export function Filtre({ secili, children, ...props }: FiltreProps) {
  return (
    <button
      {...props}
      type="button"
      aria-pressed={secili}
      className="group inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-none pointer-coarse:min-h-11 pointer-coarse:min-w-11"
    >
      <span
        className={`${HAP} outline-offset-2 outline-accent-primary group-focus-visible:outline-2 ${
          secili
            ? "border-transparent bg-accent-primary text-text-on-accent group-hover:bg-accent-hover group-active:bg-accent-pressed"
            : "border-border-default bg-bg-surface text-text-secondary group-hover:bg-accent-muted group-hover:text-accent-primary group-active:bg-bg-elevated group-active:text-accent-primary"
        }`}
      >
        {children}
      </span>
    </button>
  );
}
