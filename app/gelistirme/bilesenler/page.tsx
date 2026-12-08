// Bileşen sayfası (spec 0006, R-4, R-5): yalnız geliştirmede ve testlerde açılır; canlıda 404.
// P-2'nin sonraki paketleri (B-31…B-34) bileşenlerini buraya ekler.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import tokens from "@/design/figma-tokens.json";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bileşenler — rootandadmin",
  robots: { index: false, follow: false },
};

const ORNEK = "Ağ güvenliği, şifreleme ve İstanbul";

// Tailwind sınıfları kaynakta açıkça yazılmalı (tarama); değerler theme.css'te.
const STYLE_CLASS: Record<string, string> = {
  Display: "text-display",
  H1: "text-h1",
  H2: "text-h2",
  H3: "text-h3",
  H4: "text-h4",
  "Body Large": "text-body-large",
  Body: "text-body",
  Small: "text-small",
  Caption: "font-mono text-caption uppercase",
};
const RADIUS_CLASS: Record<string, string> = {
  small: "rounded-small",
  control: "rounded-control",
  card: "rounded-card",
  full: "rounded-full",
};
const RADIUS_LABEL: Record<string, string> = {
  small: "Küçük",
  control: "Kontrol",
  card: "Kart",
  full: "Tam",
};

const slug = (name: string) => name.toLowerCase().replace(/[/\s]+/g, "-");

function isOpen() {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.BILESEN_SAYFASI === "1"
  );
}

export default function BilesenlerPage() {
  if (!isOpen()) notFound();

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-16 px-8 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">Bileşenler</h1>
        <p className="text-body text-text-secondary">
          Figma &quot;Design System&quot; sayfasından gelen temeller. Yalnız
          geliştirmede açılır.
        </p>
      </header>

      <section aria-labelledby="renkler" className="flex flex-col gap-6">
        <h2 id="renkler" className="text-h2">
          Renkler
        </h2>
        <ul className="grid grid-cols-4 gap-6">
          {Object.entries(tokens.colors).map(([name, value]) => (
            <li
              key={name}
              data-renk={name}
              className="flex flex-col gap-3 rounded-card bg-bg-surface p-4"
            >
              <span
                aria-hidden="true"
                className="h-16 rounded-control border border-border-strong"
                style={{ background: `var(--color-${slug(name)})` }}
              />
              <span className="text-small text-text-primary">{name}</span>
              <span className="font-mono text-caption text-text-secondary">
                {value}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tipografi" className="flex flex-col gap-6">
        <h2 id="tipografi" className="text-h2">
          Tipografi
        </h2>
        <ul className="flex flex-col">
          {Object.entries(tokens.typography).map(([name, style]) => (
            <li
              key={name}
              data-yazi-stili={name}
              className="flex items-center gap-8 border-b border-border-default py-6"
            >
              <span className="flex w-[270px] shrink-0 flex-col gap-2">
                <span className="font-mono text-small text-accent-primary">
                  {name}
                </span>
                <span className="text-small text-text-secondary">
                  {style.size} / {style.lineHeight} · {style.weight}
                  {style.letterSpacingPercent
                    ? ` · %${style.letterSpacingPercent} aralık`
                    : ""}
                </span>
              </span>
              <span data-ornek className={STYLE_CLASS[name]}>
                {ORNEK}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="bosluk-ve-koseler"
        className="flex flex-col gap-6"
      >
        <h2 id="bosluk-ve-koseler" className="text-h2">
          Boşluk ve köşeler
        </h2>
        <h3 className="text-h4">Boşluk ölçeği</h3>
        <ul className="flex items-end gap-6">
          {tokens.spacing.map((px) => (
            <li
              key={px}
              data-bosluk={px}
              className="flex flex-col items-center gap-2"
            >
              <span
                aria-hidden="true"
                className="rounded-small bg-accent-muted border border-accent-primary"
                style={{ width: `${px}px`, height: `${px}px` }}
              />
              <span className="font-mono text-caption text-text-secondary">
                {px} px
              </span>
            </li>
          ))}
        </ul>
        <h3 className="text-h4">Köşeler</h3>
        <ul className="grid grid-cols-4 gap-6">
          {Object.entries(tokens.radius).map(([name, px]) => (
            <li
              key={name}
              data-kose={name}
              className="flex items-center gap-5 rounded-card bg-bg-surface p-6"
            >
              <span
                aria-hidden="true"
                className={`size-16 shrink-0 border border-accent-primary bg-accent-muted ${RADIUS_CLASS[name]}`}
              />
              <span className="flex flex-col gap-2">
                <span className="text-body font-semibold">
                  {RADIUS_LABEL[name]} · {name === "full" ? "tam" : `${px} px`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
