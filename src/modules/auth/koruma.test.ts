// Oturum denetimi unutulan panel kodu doğrulama komutunu kırmızı yapar (spec 0102, AC-10; B-100).
import { describe, expect, it } from "vitest";
import { findUnguarded, readSources } from "./koruma";

// Bilerek oturumsuz çalışan giriş noktaları: `dosya#ad` → gerekçe.
const HERKESE_ACIK: Record<string, string> = {};

const sources = readSources();

describe("depodaki kod", () => {
  it("panel sayfaları, rota işleyicileri ve sunucu işlemleri ilk iş olarak requireSession çağırır", () => {
    const unguarded = sources.flatMap(([file, source]) =>
      findUnguarded(file, source),
    );
    // Listede olup artık bulunmayan kayıt da farktır.
    expect(
      unguarded.sort(),
      "İlk satır `await requireSession()` olmalı (docs/security.md). Bilerek herkese açıksa gerekçesiyle HERKESE_ACIK listesine ekle.",
    ).toEqual(Object.keys(HERKESE_ACIK).sort());
  });

  it("tarama panelin bugünkü dosyalarını görür", () => {
    const files = sources.map(([file]) => file);
    expect(files).toContain("app/(admin)/yonetim/(panel)/page.tsx");
    expect(files).toContain("app/(admin)/yonetim/(panel)/layout.tsx");
    expect(files).toContain("src/modules/auth/sign-out-action.ts");
  });

  // Giriş ekranı (B-39) gelince bu test, girişi çağıran tek yeri yazacak şekilde değişir.
  it("siteden giriş yapmayı sağlayan sayfa ya da işlem yok (AC-2)", () => {
    const callers = sources
      .filter(
        ([file, source]) =>
          !file.startsWith("src/modules/auth/") &&
          /\b(?:girisYap|koduDogrula)\b|modules\/auth\/accounts/.test(source),
      )
      .map(([file]) => file);
    expect(callers).toEqual([]);
  });
});

describe("korumasız kodu yakalar", () => {
  const PAGE = "app/(admin)/yonetim/(panel)/bloglar/page.tsx";
  const ROUTE = "app/api/medya/route.ts";
  const ACTION = "src/ui/yonetim/islem.ts";
  const IMPORT = `import { requireSession } from "@/src/modules/auth";\n`;
  const GUARD = "await requireSession();";

  it.each([
    ["denetimsiz sayfa", PAGE, `export default function P() {}`, "default"],
    [
      "denetimsiz yerleşim",
      "app/(admin)/yonetim/yeni/layout.tsx",
      `export default async function L({ children }) { return children; }`,
      "default",
    ],
    [
      "geç çağrı",
      PAGE,
      `${IMPORT}export default async function P() { const x = await oku(); ${GUARD} }`,
      "default",
    ],
    [
      "beklenmeyen çağrı",
      PAGE,
      `${IMPORT}export default async function P() { requireSession(); }`,
      "default",
    ],
    [
      "başka yerden gelen aynı adlı fonksiyon",
      PAGE,
      `import { requireSession } from "./sahte";\nexport default async function P() { ${GUARD} }`,
      "default",
    ],
    [
      "koşula bağlı çağrı",
      PAGE,
      `${IMPORT}export default async function P() { if (x) { ${GUARD} } }`,
      "default",
    ],
    [
      "denetimsiz sayfa bilgisi",
      PAGE,
      `${IMPORT}export async function generateMetadata() { return {}; }\nexport default async function P() { ${GUARD} }`,
      "generateMetadata",
    ],
    [
      "(admin) klasörü unutulmuş panel sayfası",
      "app/yonetim/raporlar/page.tsx",
      `export default function P() {}`,
      "default",
    ],
    [
      "başka gruptaki panel sayfası",
      "app/(site)/@yan/(.)yonetim/page.tsx",
      `export default function P() {}`,
      "default",
    ],
    [
      "paylaşım görseli",
      "app/(admin)/yonetim/(panel)/bloglar/[id]/opengraph-image.tsx",
      `export default async function G() { return oku(); }`,
      "default",
    ],
    [
      "veri okuyan bulunamadı ekranı",
      "app/(admin)/yonetim/(panel)/bloglar/not-found.tsx",
      `export default async function N() { return oku(); }`,
      "default",
    ],
    [
      "modülden veri alan yükleniyor ekranı",
      "app/(admin)/yonetim/(panel)/bloglar/loading.tsx",
      `import { x } from "@/src/modules/content";\nexport default function L() { return x; }`,
      "default",
    ],
    [
      "denetimden önce çalışan varsayılan parametre",
      PAGE,
      `${IMPORT}export default async function P({ a = oku() }) { ${GUARD} }`,
      "default",
    ],
    ["yeniden dışa açma", PAGE, `export { default } from "./x";`, "default"],
    [
      "sarmalanmış sayfa",
      PAGE,
      `${IMPORT}export default sar(async () => { ${GUARD} });`,
      "default",
    ],
    [
      "denetimsiz rota",
      ROUTE,
      `${IMPORT}export async function GET() { ${GUARD} }\nexport const POST = async () => {};`,
      "POST",
    ],
    [
      "listeyle açılan rota",
      ROUTE,
      `async function sil() {}\nexport { sil as DELETE };`,
      "DELETE",
    ],
    ["toptan dışa açma", ROUTE, `export * from "./x";`, "*"],
    [
      "denetimsiz işlem dosyası",
      ACTION,
      `"use server";\n${IMPORT}export async function a() { ${GUARD} }\nexport async function b() {}`,
      "b",
    ],
    [
      "sayfa içindeki işlem",
      PAGE,
      `${IMPORT}export default async function P() { ${GUARD}\nasync function kaydet() { "use server"; await yaz(); } }`,
      "satır 3",
    ],
  ])("%s", (_ad, file, source, name) => {
    expect(findUnguarded(file, source)).toEqual([`${file}#${name}`]);
  });

  it.each([
    [
      "sonucu kullanan sayfa",
      PAGE,
      `${IMPORT}export const dynamic = "force-dynamic";\nexport default async function P() { const { ad } = ${GUARD} return ad; }`,
    ],
    [
      "ok fonksiyonu",
      PAGE,
      `${IMPORT}const P = async () => { ${GUARD} };\nexport default P;`,
    ],
    [
      "satır içi işlem",
      ACTION,
      `${IMPORT}export const a = async () => { "use server"; ${GUARD} };`,
    ],
    [
      "panel dışı sayfa",
      "app/(site)/blog/page.tsx",
      `export default function P() {}`,
    ],
    [
      "sabit yazılı bulunamadı ekranı",
      "app/(admin)/yonetim/(panel)/not-found.tsx",
      `import { Dugme } from "@/src/ui/etkilesim";\nexport default function N() { return "Bulunamadı"; }`,
    ],
    [
      "yalnız tip alan yükleniyor ekranı",
      "app/(admin)/yonetim/(panel)/loading.tsx",
      `import type { X } from "@/src/modules/content";\nexport default function L() { return "Yükleniyor"; }`,
    ],
    [
      "sitenin bulunamadı ekranı",
      "app/not-found.tsx",
      `export default async function N() { return oku(); }`,
    ],
    [
      "adı benzeyen sayfa",
      "app/(site)/yonetimler/page.tsx",
      `export default function P() {}`,
    ],
    [
      "sabit varsayılan parametre",
      PAGE,
      `${IMPORT}export default async function P({ sayfa = 1 }) { ${GUARD} }`,
    ],
    ["işlem olmayan dosya", ACTION, `export function a() {}`],
  ])("doğru kodu işaretlemez: %s", (_ad, file, source) => {
    expect(findUnguarded(file, source)).toEqual([]);
  });
});
