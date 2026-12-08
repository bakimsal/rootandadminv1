// Mimari kuralların kendisini korur (spec 0004, AC-2…AC-7, AC-9): gerçek .dependency-cruiser.cjs
// kuralları örnek dosyalarla taranır; bir kural silinir ya da yolu bozulursa bu testler kırmızı olur.
import { createRequire } from "node:module";
import { join } from "node:path";
import { cruise, type IConfiguration } from "dependency-cruiser";
import { describe, expect, it } from "vitest";
import { findMisnamedClientFiles } from "../../scripts/check-client-files";

const require = createRequire(import.meta.url);
const config = require("../../.dependency-cruiser.cjs") as IConfiguration;
const fixtures = join(import.meta.dirname, "fixtures");

async function violationsIn(scenario: string) {
  const result = await cruise(["."], {
    baseDir: join(fixtures, scenario),
    validate: true,
    ruleSet: { forbidden: config.forbidden, required: config.required },
    tsPreCompilationDeps: true,
    doNotFollow: config.options?.doNotFollow,
  });
  if (typeof result.output === "string") throw new Error(result.output);
  return result.output.summary.violations
    .map((v) => `${v.rule.name}: ${v.from}`)
    .sort();
}

describe("mimari kurallar (spec 0004)", () => {
  it("FD-1: ziyaretçi sayfası public dışı modül dosyasını içe aktaramaz", async () => {
    expect(await violationsIn("fd1-ihlal")).toEqual([
      "FD-1: app/(site)/sayfa.tsx",
    ]);
  });

  it("FD-1 izinli: ziyaretçi sayfası public.ts'i içe aktarabilir", async () => {
    expect(await violationsIn("fd1-izinli")).toEqual([]);
  });

  it("FD-2: db dışı dosya Prisma'yı, sürücüyü ya da üretilen istemciyi içe aktaramaz", async () => {
    expect(await violationsIn("fd2-ihlal")).toEqual([
      "FD-2: app/sayfa.tsx",
      "FD-2: e2e/test.spec.ts",
      "FD-2: prisma/seed.ts",
      "FD-2: src/lib/yardimci.ts",
      "FD-2: src/modules/content/sorgu.ts",
    ]);
  });

  it("FD-2 izinli: db Prisma'yı içe aktarabilir, diğerleri db girişini kullanır", async () => {
    expect(await violationsIn("fd2-izinli")).toEqual([]);
  });

  it("FD-3: modül başka modülün iç dosyasını içe aktaramaz", async () => {
    expect(await violationsIn("fd3-ihlal")).toEqual([
      "FD-3: src/modules/content/a.ts",
    ]);
  });

  it("FD-3 izinli: başka modülün index.ts'i ve aynı modül içi", async () => {
    expect(await violationsIn("fd3-izinli")).toEqual([]);
  });

  it("FD-4: *.client dosyası modül içe aktaramaz", async () => {
    expect(await violationsIn("fd4-istemci-ihlal")).toEqual([
      "FD-4: src/components/kart.client.tsx",
    ]);
  });

  it("FD-4 izinli: *.client dosyası modül dışını içe aktarabilir", async () => {
    expect(await violationsIn("fd4-istemci-izinli")).toEqual([]);
  });

  it("FD-4: public.ts server-only içe aktarmazsa ihlal", async () => {
    expect(await violationsIn("fd4-server-only-ihlal")).toEqual([
      "FD-4-server-only: src/modules/content/public.ts",
    ]);
  });

  it("FD-4 izinli: server-only içe aktaran public.ts", async () => {
    expect(await violationsIn("fd4-server-only-izinli")).toEqual([]);
  });

  it("FD-4: use client ile başlayıp adı yanlış olan dosya bulunur", () => {
    expect(
      findMisnamedClientFiles(["app"], join(fixtures, "istemci-adi")).sort(),
    ).toEqual(["app/yanlis.tsx", "app/yorumlu.tsx"]);
  });

  it("kural mesajları Türkçe ve FD numarasıyla başlar", () => {
    const rules = [...(config.forbidden ?? []), ...(config.required ?? [])];
    expect(rules.map((r) => r.name).sort()).toEqual([
      "FD-1",
      "FD-2",
      "FD-3",
      "FD-4",
      "FD-4-server-only",
    ]);
    for (const rule of rules) {
      const number = rule.name?.slice(0, 4);
      expect(rule.comment).toMatch(new RegExp(`^${number} — `));
    }
  });
});
