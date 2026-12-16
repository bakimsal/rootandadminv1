// Tasarım değerleri Figma ile aynı mı (spec 0006, AC-1): app/theme.css, Figma dışa aktarımıyla
// (design/figma-tokens.json) tek tek karşılaştırılır; fazla ya da eksik değişken de hatadır.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Style = {
  family: string;
  weight: number;
  size: number;
  lineHeight: number;
  letterSpacingPercent: number;
};
type Tokens = {
  colors: Record<string, string>;
  typography: Record<string, Style>;
  spacing: number[];
  radius: Record<string, number>;
};

const root = join(import.meta.dirname, "../..");
const tokens = JSON.parse(
  readFileSync(join(root, "design/figma-tokens.json"), "utf8"),
) as Tokens;
const css = readFileSync(join(root, "app/theme.css"), "utf8");

// `--ad: değer;` satırları (yorumlar ve `--x-*: initial` sıfırlamaları hariç).
const vars = new Map<string, string>();
for (const [, name, value] of css
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
  if (value.trim() !== "initial") vars.set(name, value.trim());
}

const slug = (name: string) => name.toLowerCase().replace(/[/\s]+/g, "-");
const familyVar: Record<string, string> = {
  Inter: "--font-sans",
  "JetBrains Mono": "--font-mono",
};

function expected(): Map<string, string> {
  const map = new Map<string, string>();
  for (const [name, value] of Object.entries(tokens.colors)) {
    map.set(`--color-${slug(name)}`, value);
  }
  for (const [name, style] of Object.entries(tokens.typography)) {
    const base = `--text-${slug(name)}`;
    map.set(base, `${style.size}px`);
    map.set(`${base}--line-height`, `${style.lineHeight}px`);
    map.set(`${base}--font-weight`, String(style.weight));
    map.set(`${base}--letter-spacing`, `${style.letterSpacingPercent / 100}em`);
  }
  for (const [name, value] of Object.entries(tokens.radius)) {
    map.set(`--radius-${name}`, `${value}px`);
  }
  map.set("--spacing", "4px");
  return map;
}

describe("tasarım değerleri Figma ile aynı (app/theme.css ↔ design/figma-tokens.json)", () => {
  it("her renk, yazı stili ve köşe değeri birebir aynı", () => {
    for (const [name, value] of expected()) {
      expect(vars.get(name), name).toBe(value);
    }
  });

  it("tema dosyasında Figma'da olmayan renk, yazı stili ya da köşe yok", () => {
    const ours = [...vars.keys()].filter((name) =>
      /^--(color|text|radius)-/.test(name),
    );
    expect(ours.sort()).toEqual(
      [...expected().keys()].filter((n) => n !== "--spacing").sort(),
    );
  });

  it("Tailwind'in varsayılan renk, yazı boyutu ve köşe değerleri kapalı", () => {
    for (const reset of ["--color-*", "--text-*", "--radius-*"]) {
      expect(css).toContain(`${reset}: initial;`);
    }
  });

  it("boşluk ölçeği 4 px tabanının katları", () => {
    expect(vars.get("--spacing")).toBe("4px");
    for (const step of tokens.spacing) expect(step % 4).toBe(0);
  });

  it("yazı aileleri Figma'dakiler ve yazı tipi değişkenlerine bağlı", () => {
    const families = new Set(
      Object.values(tokens.typography).map((s) => s.family),
    );
    expect([...families].sort()).toEqual(["Inter", "JetBrains Mono"]);
    expect(vars.get(familyVar.Inter)).toMatch(/^var\(--font-inter\)/);
    expect(vars.get(familyVar["JetBrains Mono"])).toMatch(
      /^var\(--font-jetbrains-mono\)/,
    );
  });
});
