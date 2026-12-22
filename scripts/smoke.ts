// Canlı ya da ön izleme ortamının sağlık denetimi (spec 0005, R-11, AC-5, AC-8):
// `npm run smoke -- <adres>`. Görünürlük kuralını örnek veriyle denetler ve yayımlanmış yazıya
// ardışık istekler atar (bağlantı havuzu). İnternete çıktığı için doğrulama komutunun parçası değildir.
// Ön izleme koruması için VERCEL_AUTOMATION_BYPASS_SECRET tanımlıysa başlık olarak gönderilir; değeri yazdırılmaz.
import { pathToFileURL } from "node:url";

// Örnek veri: src/modules/content/seed.ts.
const PUBLISHED = {
  path: "/blog/ornek-yayinda-yazi",
  title: "Örnek yayımlanmış yazı",
};
const SCHEDULED = {
  path: "/blog/ornek-zamanlanmis-yazi",
  title: "Örnek zamanlanmış yazı",
};
const HIDDEN = [
  { path: "/blog/ornek-taslak-yazi", title: "Örnek taslak yazı" },
  SCHEDULED,
];

export type SmokeOptions = {
  requests?: number;
  timeoutMs?: number;
  bypassSecret?: string;
};

type Answer = { status: number; body: string } | { error: string };

// Koruma anahtarı yalnız https adreslerine gider (spec 0005, review L-1): yanlış ya da şifresiz bir adrese sızmasın.
export function bypassHeaders(
  url: string,
  bypassSecret: string | undefined,
): Record<string, string> {
  return bypassSecret && new URL(url).protocol === "https:"
    ? { "x-vercel-protection-bypass": bypassSecret }
    : {};
}

async function get(
  url: string,
  timeoutMs: number,
  bypassSecret: string | undefined,
): Promise<Answer> {
  try {
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      headers: bypassHeaders(url, bypassSecret),
    });
    return { status: response.status, body: await response.text() };
  } catch (error) {
    const cause = (error as { cause?: { code?: string } }).cause?.code;
    const name = (error as Error).name;
    return {
      error:
        name === "TimeoutError"
          ? `zaman aşımı (${timeoutMs} ms)`
          : `bağlantı hatası (${cause ?? (error as Error).message})`,
    };
  }
}

function describe(answer: Answer): string {
  return "error" in answer ? answer.error : `durum ${answer.status}`;
}

// Yayın tarihi gelen zamanlanmış yazı görünür (BR-2); tarih sayfada yoksa gelmemiş sayılır.
function isDue(body: string): boolean {
  const date = /<time dateTime="([^"]+)"/i.exec(body)?.[1];
  return date !== undefined && Date.parse(date) <= Date.now();
}

export async function checkSite(
  baseUrl: string,
  options: SmokeOptions = {},
): Promise<string[]> {
  const { requests = 50, timeoutMs = 15_000, bypassSecret } = options;
  const base = URL.parse(baseUrl);
  if (!base || (base.protocol !== "https:" && base.protocol !== "http:")) {
    return [`Geçersiz adres: ${baseUrl} (http ya da https olmalı)`];
  }
  const url = (path: string) => new URL(path, base).href;
  const failures: string[] = [];

  const published = await get(url(PUBLISHED.path), timeoutMs, bypassSecret);
  if ("error" in published || published.status !== 200) {
    failures.push(
      `${PUBLISHED.path}: 200 bekleniyordu, ${describe(published)} geldi`,
    );
  } else if (!published.body.includes(PUBLISHED.title)) {
    failures.push(`${PUBLISHED.path}: sayfada "${PUBLISHED.title}" yok`);
  }

  for (const hidden of HIDDEN) {
    const answer = await get(url(hidden.path), timeoutMs, bypassSecret);
    if (
      hidden === SCHEDULED &&
      "body" in answer &&
      answer.status === 200 &&
      isDue(answer.body)
    ) {
      continue;
    }
    if ("error" in answer || answer.status !== 404) {
      failures.push(
        `${hidden.path}: 404 bekleniyordu, ${describe(answer)} geldi`,
      );
    } else if (answer.body.includes(hidden.title)) {
      failures.push(`${hidden.path}: 404 sayfasında gizli başlık geçiyor`);
    }
  }

  for (let i = 1; i <= requests; i++) {
    const answer = await get(url(PUBLISHED.path), timeoutMs, bypassSecret);
    if ("error" in answer || answer.status !== 200) {
      failures.push(
        `${PUBLISHED.path}: ardışık istek ${i}/${requests}, ${describe(answer)}`,
      );
    }
  }

  return failures;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const baseUrl = process.argv[2];
  if (!baseUrl) {
    console.error(
      "Kullanım: npm run smoke -- <adres> (örn. https://…vercel.app)",
    );
    process.exit(1);
  }
  const requests = 50;
  const failures = await checkSite(baseUrl, {
    requests,
    bypassSecret: process.env.VERCEL_AUTOMATION_BYPASS_SECRET || undefined,
  });
  if (failures.length > 0) {
    console.error(`Denetim başarısız: ${baseUrl}`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }
  console.log(
    `Denetim geçti: ${baseUrl} — yayımlanmış yazı 200, taslak 404, zamanlanmış yazı 404 ya da tarihi gelmiş, ${requests} ardışık istekte hata yok.`,
  );
}
