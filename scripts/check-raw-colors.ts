// Ham renk yasağı (spec 0006, R-6, AC-6): renk değerleri yalnız app/theme.css'te yazılır;
// bileşenler ve sayfalar Figma'dan türeyen değişkenleri (bg-bg-base, var(--color-…)) kullanır.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const SOURCE_FILE = /\.(ts|tsx|css)$/;
const SKIPPED_DIRS = new Set(["node_modules", "generated", ".next"]);
const ALLOWED_FILES = new Set(["app/theme.css"]);

// CSS'in adlandırılmış renkleri (148). Tailwind keyfi değerlerinde (`bg-[red]`, `text-[color:white]`)
// temadan bağımsız üretildikleri için ayrıca yakalanır (review L-1). `transparent`, `currentColor` serbest.
const NAMED_COLORS =
  "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen".split(
    " ",
  );

// #rgb, #rgba, #rrggbb, #rrggbbaa (Tailwind'in [#…] keyfi değerleri dahil), renk fonksiyonları ve keyfi
// değerde adlandırılmış renk; büyük-küçük harf ayrımsız (`RGB(…)`, review L-1).
// Önünde harf/& olan (HTML varlıkları) ve ardından harf/rakam/tire gelen (#icerik gibi bağlantılar) eşleşmez.
const RAW_COLOR = new RegExp(
  [
    String.raw`(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])`,
    String.raw`\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(`,
    String.raw`-\[(?:color:)?(?:${NAMED_COLORS.join("|")})\]`,
    // B-36: keyfi özellik (`[color:red]`) ve bileşik keyfi değer (`shadow-[0_0_4px_red]`).
    String.raw`(?<=-\[[^\]\s"']*[_,(:]|\[[a-z-]+:(?:[^\]\s"']*[_,(])?)(?:${NAMED_COLORS.join("|")})(?=[\]_,)/])`,
  ].join("|"),
  "gi",
);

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
