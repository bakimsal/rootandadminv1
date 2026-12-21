// Şerit denetimi (spec 0007, R-1, R-2; docs/ekip-plani.md bölüm 4): her dosyanın tek sahibi var ve bir dal
// yalnız kendi şeridinin dosyalarını değiştirir. Şeridi dal adı, sahipliği docs/sahiplik.json belirler.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const LISTELER = ["A", "B", "belge", "ortak"] as const;
export type Sahip = (typeof LISTELER)[number];
export type Harita = Record<Sahip, string[]>;
export type Izin = "A" | "B" | "bagimlilik" | "hepsi";

const HARITA_YOLU = "docs/sahiplik.json";
const ANA_DAL = "origin/main";
const SAHIP_ADI: Record<Sahip, string> = {
  A: "Baki'nin (Şerit A) dosyası",
  B: "Buğra'nın (Şerit B) dosyası",
  belge: "ikisine açık belge",
  ortak: "ortak (dondurulmuş) dosya",
};
const IZIN_ADI: Record<Izin, string> = {
  A: "Şerit A (Baki)",
  B: "Şerit B (Buğra)",
  bagimlilik: "yalnız bağımlılık",
  hepsi: "ortak",
};
// deps/ dalının package.json'da değiştirebildiği bölümler.
const BAGIMLILIK_ALANLARI = [
  "dependencies",
  "devDependencies",
  "overrides",
  "allowScripts",
];

function desen(yol: string): RegExp {
  const kaynak = yol
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replaceAll("**", "\0")
    .replaceAll("*", "[^/]*")
    .replaceAll("\0", ".*")
    .replaceAll("<zaman>", "\\d{14}");
  return new RegExp(`^${kaynak}$`);
}

export function sahipleriBul(harita: Harita, dosya: string): Sahip[] {
  return LISTELER.filter((liste) => {
    const uyar = (yol: string) => desen(yol).test(dosya);
    const [istisna, dahil] = [true, false].map((unlem) =>
      harita[liste].filter((yol) => yol.startsWith("!") === unlem),
    );
    return dahil.some(uyar) && !istisna.some((yol) => uyar(yol.slice(1)));
  });
}

// Tek sahibi olmayan dosyalar için mesajlar (AC-1).
export function sahiplikHatalari(harita: Harita, dosyalar: string[]): string[] {
  return dosyalar.flatMap((dosya) => {
    const sahipler = sahipleriBul(harita, dosya);
    if (sahipler.length === 1) return [];
    return sahipler.length === 0
      ? `Şerit — ${dosya} sahipsiz: ${HARITA_YOLU}'da bir sahibi yok. Dosyayı kendi klasörüne koy ya da sahibini chore/ortak-… dalında birlikte ekleyin (docs/ekip-plani.md).`
      : `Şerit — ${dosya} birden çok listede (${sahipler.join(", ")}): ${HARITA_YOLU}'da tek sahibi kalmalı.`;
  });
}

export function izinBul(dal: string): Izin | null {
  // GitHub'ın "Revert" düğmesi `revert-<PR>-<dal>` açar; geri alma ortak iştir (docs/git.md).
  // Son ad yalnız bu denetimi getiren daldır; birleşince silinir.
  if (
    /^chore\/ortak-./.test(dal) ||
    /^revert-\d+-./.test(dal) ||
    dal === "feature/0007-ekip-altyapisi"
  ) {
    return "hepsi";
  }
  if (/^deps\/./.test(dal)) return "bagimlilik";
  if (/^(?:(?:feature|change)\/01\d\d|(?:fix|trivial)\/a)-./.test(dal)) {
    return "A";
  }
  if (/^(?:(?:feature|change)\/02\d\d|(?:fix|trivial)\/b)-./.test(dal)) {
    return "B";
  }
  return null;
}

export function dalHatasi(dal: string): string {
  return `Şerit — dal adından şerit anlaşılmıyor: "${dal}". Baki: feature/01xx-…, change/01xx-…, fix/a-…, trivial/a-…; Buğra: feature/02xx-…, change/02xx-…, fix/b-…, trivial/b-…; paket eklemek: deps/…; ikinizin işi: chore/ortak-… (docs/git.md).`;
}

export function seritHatalari(
  harita: Harita,
  izin: Izin,
  degisen: string[],
): string[] {
  if (izin === "hepsi") return [];
  if (izin === "bagimlilik") {
    return degisen
      .filter((d) => d !== "package.json" && d !== "package-lock.json")
      .map(
        (d) =>
          `Şerit — ${d}: deps/ dalı yalnız package.json ve package-lock.json değiştirir (docs/git.md).`,
      );
  }
  return degisen.flatMap((dosya) => {
    const sahipler = sahipleriBul(harita, dosya);
    // Sahipsiz dosyayı sahiplikHatalari söyler; burada yalnız başkasının dosyası.
    if (
      sahipler.length === 0 ||
      sahipler.some((sahip) => sahip === izin || sahip === "belge")
    ) {
      return [];
    }
    return `Şerit — ${dosya} ${SAHIP_ADI[sahipler[0]]}; bu dal ${IZIN_ADI[izin]}. Sahibine iş aç ya da chore/ortak-… dalında birlikte değiştirin (docs/ekip-plani.md).`;
  });
}

export function paketHatalari(eski: string, yeni: string): string[] {
  const oku = (metin: string) => JSON.parse(metin) as Record<string, unknown>;
  const [a, b] = [oku(eski), oku(yeni)];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter(
      (alan) =>
        !BAGIMLILIK_ALANLARI.includes(alan) &&
        JSON.stringify(a[alan]) !== JSON.stringify(b[alan]),
    )
    .map(
      (alan) =>
        `Şerit — package.json "${alan}": deps/ dalı yalnız bağımlılık bölümlerini değiştirir (docs/git.md).`,
    );
}

export type Ortam = Partial<
  Record<"GITHUB_EVENT_NAME" | "GITHUB_HEAD_REF" | "GITHUB_REF_NAME", string>
>;

export function denetle(kok: string, ortam: Ortam = {}): string[] {
  const git = (...args: string[]) =>
    execFileSync("git", args, {
      cwd: kok,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  const liste = (...args: string[]) =>
    git(...args)
      .split("\0")
      .filter(Boolean);
  const dene = (...args: string[]) => {
    try {
      return git(...args);
    } catch {
      return null;
    }
  };

  const yeniler = liste("ls-files", "--others", "--exclude-standard", "-z");
  const mevcut = [...liste("ls-files", "-z"), ...yeniler].filter((dosya) =>
    existsSync(join(kok, dosya)),
  );
  const buradaki = JSON.parse(
    readFileSync(join(kok, HARITA_YOLU), "utf8"),
  ) as Harita;
  const hatalar = sahiplikHatalari(buradaki, mevcut);

  const cekmeIstegi = ortam.GITHUB_EVENT_NAME === "pull_request";
  const dal =
    (cekmeIstegi ? ortam.GITHUB_HEAD_REF : ortam.GITHUB_REF_NAME) ||
    git("branch", "--show-current").trim();
  // Yalnız gerçek main serbest; başka bir depodan `main` adlı dalla gelen istek değil.
  if (dal === "main" && !cekmeIstegi) return hatalar;

  const izin = izinBul(dal);
  if (!izin) return [...hatalar, dalHatasi(dal)];

  const ata = dene("merge-base", ANA_DAL, "HEAD")?.trim();
  if (!ata) {
    return [
      ...hatalar,
      `Şerit — ${ANA_DAL} bulunamadı, değişiklikler karşılaştırılamıyor. \`git fetch origin main\` çalıştır; CI'da checkout fetch-depth: 0 olmalı.`,
    ];
  }

  if (izin === "hepsi") return hatalar;

  // Taşıma, silme + ekleme sayılır; commit'lenmemiş değişiklikler de dahil.
  const degisen = [
    ...liste("diff", "--name-only", "--no-renames", "-z", ata),
    ...yeniler,
  ];
  // Dal kendi haritasıyla kendine izin veremez: main'deki harita uygulanır.
  const anaHarita = dene("show", `${ANA_DAL}:${HARITA_YOLU}`);
  if (!anaHarita) {
    return [
      ...hatalar,
      `Şerit — ${ANA_DAL}'de ${HARITA_YOLU} yok, sahiplik denetlenemiyor. \`git fetch origin main\` çalıştır.`,
    ];
  }
  hatalar.push(
    ...seritHatalari(JSON.parse(anaHarita) as Harita, izin, degisen),
  );
  if (izin === "bagimlilik" && degisen.includes("package.json")) {
    hatalar.push(
      ...paketHatalari(
        git("show", `${ata}:package.json`),
        readFileSync(join(kok, "package.json"), "utf8"),
      ),
    );
  }
  return hatalar;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const hatalar = denetle(process.cwd(), process.env as Ortam);
  for (const hata of hatalar) console.error(hata);
  process.exit(hatalar.length > 0 ? 1 : 0);
}
