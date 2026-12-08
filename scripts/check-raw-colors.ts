// Ham renk yasağı (spec 0006, R-6, AC-6): renk değerleri yalnız app/theme.css'te yazılır;
// bileşenler ve sayfalar Figma'dan türeyen değişkenleri (bg-bg-base, var(--color-…)) kullanır.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const SOURCE_FILE = /\.(ts|tsx|css)$/;
const SKIPPED_DIRS = new Set(["node_modules", "generated", ".next"]);
const ALLOWED_FILES = new Set(["app/theme.css"]);

// #rgb, #rgba, #rrggbb, #rrggbbaa (Tailwind'in [#…] keyfi değerleri dahil) ve renk fonksiyonları.
// Önünde harf/& olan (HTML varlıkları) ve ardından harf/rakam/tire gelen (#icerik gibi bağlantılar) eşleşmez.
const RAW_COLOR =
  /(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/g;

export type RawColor = { file: string; line: number; value: string };

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) yield* walk(join(dir, entry.name));
    } else if (SOURCE_FILE.test(entry.name)) {
      yield join(dir, entry.name);
    }
  }
}

export function findRawColors(
  roots: string[],
  base = process.cwd(),
): RawColor[] {
  const found: RawColor[] = [];
  for (const root of roots) {
    for (const path of walk(join(base, root))) {
      const file = relative(base, path).replaceAll("\\", "/");
      if (ALLOWED_FILES.has(file)) continue;
      readFileSync(path, "utf8")
        .split(/\r?\n/)
        .forEach((text, index) => {
          for (const match of text.matchAll(RAW_COLOR)) {
            found.push({ file, line: index + 1, value: match[0] });
          }
        });
    }
  }
  return found;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const found = findRawColors(["app", "src"]);
  for (const { file, line, value } of found) {
    console.error(
      `Renk — ham renk değeri yalnız app/theme.css'te yazılır, değişken kullan: ${file}:${line} → ${value} (docs/conventions.md)`,
    );
  }
  process.exit(found.length > 0 ? 1 : 0);
}
