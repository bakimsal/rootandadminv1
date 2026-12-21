// Şerit denetiminin kendisini korur (spec 0007, AC-1…AC-3).
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  denetle,
  izinBul,
  paketHatalari,
  sahipleriBul,
  sahiplikHatalari,
  type Harita,
} from "../../scripts/check-lanes";

const kok = join(import.meta.dirname, "../..");
const harita = JSON.parse(
  readFileSync(join(kok, "docs/sahiplik.json"), "utf8"),
) as Harita;

describe("sahiplik haritası (docs/sahiplik.json)", () => {
  it("depodaki izlenen her dosyanın tam bir sahibi var", () => {
    const dosyalar = execFileSync("git", ["ls-files", "-z"], {
      cwd: kok,
      encoding: "utf8",
    })
      .split("\0")
      .filter(Boolean);
    expect(dosyalar.length).toBeGreaterThan(100);
    expect(sahiplikHatalari(harita, dosyalar)).toEqual([]);
  });

  it.each([
    ["src/modules/content/visibility.ts", "A"],
    ["src/modules/content/public.ts", "B"],
    ["src/modules/content/ziyaretci-sorgulari.int.test.ts", "B"],
    ["app/(admin)/yonetim/(panel)/page.tsx", "B"],
    ["app/(admin)/yonetim/(panel)/layout.tsx", "A"],
    ["app/(admin)/yonetim/(panel)/bloglar/[id]/page.tsx", "A"],
    ["app/(admin)/yonetim/(giris)/yeni-sifre/page.tsx", "A"],
    ["app/(site)/blog/[slug]/page.tsx", "B"],
    ["prisma/migrations/20270101000000_media_ilk/migration.sql", "B"],
    ["prisma/migrations/20270101000000_auth_ilk/migration.sql", "A"],
    // Modül yalnız zamandan hemen sonra aranır; adın devamındaki başka bir modül adı sahibi değiştirmez.
    ["prisma/migrations/20270101000000_content_media_id/migration.sql", "A"],
    ["prisma/migrations/20270101000000_media_content_id/migration.sql", "B"],
    ["scripts/check-raw-colors.ts", "A"],
    ["scripts/check-lanes.ts", "ortak"],
    ["src/lib/result.ts", "A"],
    ["proxy.ts", "A"],
    ["scripts/yedek.ts", "A"],
    ["app/(admin)/yonetim/(panel)/loading.tsx", "A"],
    ["app/sitemap.test.ts", "B"],
    ["app/opengraph-image.tsx", "B"],
    ["next.config.ts", "ortak"],
    ["specs/active/0100-etkilesim.md", "A"],
    ["specs/plans/0200-plan.md", "B"],
    ["specs/backlog.md", "belge"],
    ["package.json", "ortak"],
  ])("%s → %s", (dosya, sahip) => {
    expect(sahipleriBul(harita, dosya)).toEqual([sahip]);
  });

  it("sahipsiz ve çift sahipli dosyayı adıyla söyler", () => {
    const cift: Harita = { ...harita, B: [...harita.B, "package.json"] };
    expect(sahiplikHatalari(harita, ["src/yeni/a.ts"])).toEqual([
      expect.stringContaining("src/yeni/a.ts sahipsiz"),
    ]);
    expect(sahiplikHatalari(cift, ["package.json"])).toEqual([
      expect.stringContaining("package.json birden çok listede (B, ortak)"),
    ]);
  });
});

describe("dal adı → izin", () => {
  it.each([
    ["feature/0100-etkilesim", "A"],
    ["change/0104-x", "A"],
    ["fix/a-x", "A"],
    ["trivial/a-x", "A"],
    ["feature/0200-medya", "B"],
    ["change/0210-x", "B"],
    ["fix/b-x", "B"],
    ["trivial/b-x", "B"],
    ["deps/sharp", "bagimlilik"],
    ["chore/ortak-x", "hepsi"],
    ["feature/0007-ekip-altyapisi", "hepsi"],
    ["feature/0007-baska-is", null],
    ["revert-12-feature/0200-medya", "hepsi"],
    ["revert-medya", null],
    ["feature/0300-x", null],
    ["feature/medya", null],
    ["fix/x", null],
    ["main", null],
    ["", null],
  ])("%s → %s", (dal, izin) => {
    expect(izinBul(dal)).toBe(izin);
  });
});

it("deps/ dalı betikleri değiştiremez, bağımlılıkları değiştirebilir", () => {
  const paket = (scripts: object, dependencies: object) =>
    JSON.stringify({ scripts, dependencies });
  const eski = paket({ verify: "a" }, {});
  expect(paketHatalari(eski, paket({ verify: "a" }, { x: "1" }))).toEqual([]);
  expect(paketHatalari(eski, paket({ verify: "b" }, { x: "1" }))).toEqual([
    expect.stringContaining('package.json "scripts"'),
  ]);
});

describe("geçici git deposunda denetim", () => {
  let depo: string;
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: depo, stdio: "pipe" });
  const yaz = (dosya: string, icerik: string) => {
    mkdirSync(dirname(join(depo, dosya)), { recursive: true });
    writeFileSync(join(depo, dosya), icerik);
  };
  const dal = (ad: string) => git("checkout", "-q", "-b", ad);
  const kaydet = () => {
    git("add", "-A");
    git("commit", "-q", "-m", "x");
  };

  const kucuk: Harita = {
    A: ["a/**"],
    B: ["b/**"],
    belge: ["ortak.md"],
    ortak: ["docs/sahiplik.json", "package.json", "package-lock.json"],
  };

  beforeEach(() => {
    depo = mkdtempSync(join(tmpdir(), "serit-"));
    git("init", "-q", "-b", "main");
    git("config", "user.name", "test");
    git("config", "user.email", "test@example.invalid");
    git("config", "commit.gpgsign", "false");
    yaz("docs/sahiplik.json", JSON.stringify(kucuk));
    yaz("a/bir.ts", "a dosyasının içeriği, taşıma algılansın diye uzunca\n");
    yaz("b/bir.ts", "b dosyasının içeriği, taşıma algılansın diye uzunca\n");
    yaz("ortak.md", "belge\n");
    yaz("package.json", JSON.stringify({ scripts: { verify: "a" } }));
    kaydet();
    git("update-ref", "refs/remotes/origin/main", "HEAD");
  });

  afterEach(() => {
    rmSync(depo, { recursive: true, force: true, maxRetries: 5 });
  });

  it("kendi dosyaları ve belgeler serbest; main engel olmaz", () => {
    expect(denetle(depo)).toEqual([]);
    dal("feature/0100-x");
    yaz("a/iki.ts", "yeni");
    yaz("ortak.md", "değişti");
    expect(denetle(depo)).toEqual([]);
    kaydet();
    expect(denetle(depo)).toEqual([]);
  });

  it("karşı şeritte ekleme, değiştirme, silme ve taşıma yakalanır; commit'lenmemişken de", () => {
    dal("feature/0100-x");
    yaz("b/yeni.ts", "yeni");
    yaz("b/bir.ts", "değişti");
    expect(denetle(depo)).toEqual([
      expect.stringContaining("b/bir.ts Buğra'nın (Şerit B) dosyası"),
      expect.stringContaining("b/yeni.ts Buğra'nın (Şerit B) dosyası"),
    ]);

    git("checkout", "-q", "--", ".");
    rmSync(join(depo, "b/yeni.ts"));
    renameSync(join(depo, "b/bir.ts"), join(depo, "a/tasinan.ts"));
    kaydet();
    expect(denetle(depo)).toEqual([expect.stringContaining("b/bir.ts")]);
  });

  it("Şerit B dalı Şerit A'ya ve ortak dosyaya dokunamaz", () => {
    dal("feature/0200-x");
    yaz("a/bir.ts", "değişti");
    yaz("package.json", "{}");
    kaydet();
    expect(denetle(depo)).toEqual([
      expect.stringContaining("a/bir.ts Baki'nin (Şerit A) dosyası"),
      expect.stringContaining("package.json ortak (dondurulmuş) dosya"),
    ]);
  });

  it("dal haritayı değiştirerek kendine izin veremez", () => {
    dal("feature/0200-x");
    yaz(
      "docs/sahiplik.json",
      JSON.stringify({ ...kucuk, A: [], B: ["a/**", "b/**"] }),
    );
    yaz("a/bir.ts", "değişti");
    kaydet();
    expect(denetle(depo)).toEqual([
      expect.stringContaining("a/bir.ts Baki'nin"),
      expect.stringContaining("docs/sahiplik.json ortak"),
    ]);
  });

  it("main'de harita yoksa dalın kendi haritası geçerli olmaz", () => {
    git("rm", "-q", "--cached", "docs/sahiplik.json");
    git("commit", "-q", "-m", "haritasız main");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    dal("feature/0200-x");
    kaydet();
    expect(denetle(depo)).toEqual([
      expect.stringContaining("origin/main'de docs/sahiplik.json yok"),
    ]);
  });

  it("deps/ dalı başka dosyaya ve betiklere dokunamaz", () => {
    dal("deps/x");
    yaz("package.json", JSON.stringify({ scripts: { verify: "b" } }));
    yaz("a/bir.ts", "değişti");
    expect(denetle(depo)).toEqual([
      expect.stringContaining("a/bir.ts: deps/ dalı"),
      expect.stringContaining('package.json "scripts"'),
    ]);
  });

  it("CI: dal adı istekten okunur, çatal main'i serbest değil, origin/main yoksa durur", () => {
    dal("yerel-ad");
    yaz("b/bir.ts", "değişti");
    const istek = (ref: string) => ({
      GITHUB_EVENT_NAME: "pull_request",
      GITHUB_HEAD_REF: ref,
      GITHUB_REF_NAME: "12/merge",
    });
    expect(denetle(depo, istek("feature/0200-x"))).toEqual([]);
    expect(denetle(depo, istek("feature/0100-x"))).toHaveLength(1);
    expect(denetle(depo, istek("main"))).toEqual([
      expect.stringContaining("dal adından şerit anlaşılmıyor"),
    ]);
    expect(
      denetle(depo, { GITHUB_EVENT_NAME: "push", GITHUB_REF_NAME: "main" }),
    ).toEqual([]);

    git("update-ref", "-d", "refs/remotes/origin/main");
    expect(denetle(depo, istek("feature/0200-x"))).toEqual([
      expect.stringContaining("origin/main bulunamadı"),
    ]);
  });
});
