// Canlı ortam denetim komutunun kendisini korur (spec 0005, AC-8): yerel bir sunucu canlı siteyi taklit eder.
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { bypassHeaders, checkSite } from "../../scripts/smoke";

type Reply = { status: number; body: string };
type Handler = (path: string, count: number, req: IncomingMessage) => Reply;

const healthy: Handler = (path) => {
  if (path === "/blog/ornek-yayinda-yazi") {
    return { status: 200, body: "<h1>Örnek yayımlanmış yazı</h1>" };
  }
  return { status: 404, body: "<h1>404</h1>" };
};

let server: Server | undefined;

async function serve(handler: Handler): Promise<string> {
  const counts = new Map<string, number>();
  server = createServer((req, res) => {
    const path = req.url ?? "/";
    const count = (counts.get(path) ?? 0) + 1;
    counts.set(path, count);
    const reply = handler(path, count, req);
    res.writeHead(reply.status, { "content-type": "text/html; charset=utf-8" });
    res.end(reply.body);
  });
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server!.address() as AddressInfo).port}`;
}

afterEach(async () => {
  await new Promise((resolve) =>
    server ? server.close(resolve) : resolve(null),
  );
  server = undefined;
});

describe("canlı ortam denetimi (scripts/smoke.ts)", () => {
  it("sağlıklı sitede hata yok", async () => {
    expect(await checkSite(await serve(healthy), { requests: 50 })).toEqual([]);
  });

  it("taslak 200 dönerse hata verir", async () => {
    const base = await serve((path, count, req) =>
      path === "/blog/ornek-taslak-yazi"
        ? { status: 200, body: "<h1>Örnek taslak yazı</h1>" }
        : healthy(path, count, req),
    );
    const failures = await checkSite(base, { requests: 3 });
    expect(failures).toEqual([
      "/blog/ornek-taslak-yazi: 404 bekleniyordu, durum 200 geldi",
    ]);
  });

  it("404 sayfasında gizli başlık geçerse hata verir", async () => {
    const base = await serve((path, count, req) =>
      path === "/blog/ornek-zamanlanmis-yazi"
        ? { status: 404, body: "<p>Örnek zamanlanmış yazı</p>" }
        : healthy(path, count, req),
    );
    expect(await checkSite(base, { requests: 3 })).toEqual([
      "/blog/ornek-zamanlanmis-yazi: 404 sayfasında gizli başlık geçiyor",
    ]);
  });

  // Örnek yazı yüklendikten 7 gün sonra tarihi gelir ve BR-2 gereği görünür; canlıda 2026-12-22'de görüldü.
  it.each([
    ["tarihi gelmişse görünebilir", -60_000, []],
    [
      "tarihi gelmeden görünürse hata verir",
      60 * 60_000,
      ["/blog/ornek-zamanlanmis-yazi: 404 bekleniyordu, durum 200 geldi"],
    ],
    [
      "tarihi okunamıyorsa hata verir",
      null,
      ["/blog/ornek-zamanlanmis-yazi: 404 bekleniyordu, durum 200 geldi"],
    ],
  ])("zamanlanmış yazı: %s", async (_ad, fark, beklenen) => {
    const tarih =
      fark === null
        ? ""
        : `<time dateTime="${new Date(Date.now() + fark).toISOString()}">`;
    const base = await serve((path, count, req) =>
      path === "/blog/ornek-zamanlanmis-yazi"
        ? { status: 200, body: `<h1>Örnek zamanlanmış yazı</h1>${tarih}` }
        : healthy(path, count, req),
    );
    expect(await checkSite(base, { requests: 1 })).toEqual(beklenen);
  });

  it("ardışık isteklerden biri 500 dönerse sırasıyla söyler", async () => {
    // İlk istek görünürlük denetimidir; 31. istek ardışık isteklerin 30.'sudur.
    const base = await serve((path, count, req) =>
      path === "/blog/ornek-yayinda-yazi" && count === 31
        ? { status: 500, body: "" }
        : healthy(path, count, req),
    );
    expect(await checkSite(base, { requests: 50 })).toEqual([
      "/blog/ornek-yayinda-yazi: ardışık istek 30/50, durum 500",
    ]);
  });

  it("yayımlanmış yazının başlığı yoksa hata verir", async () => {
    const base = await serve((path, count, req) =>
      path === "/blog/ornek-yayinda-yazi"
        ? { status: 200, body: "<h1>Başka</h1>" }
        : healthy(path, count, req),
    );
    expect(await checkSite(base, { requests: 1 })).toEqual([
      '/blog/ornek-yayinda-yazi: sayfada "Örnek yayımlanmış yazı" yok',
    ]);
  });

  it("kapalı adreste bağlantı hatası verir", async () => {
    const base = await serve(healthy);
    await new Promise((resolve) => server!.close(resolve));
    server = undefined;
    const failures = await checkSite(base, { requests: 1 });
    expect(failures).toHaveLength(4);
    expect(failures[0]).toMatch(
      /^\/blog\/ornek-yayinda-yazi: 200 bekleniyordu, bağlantı hatası \(ECONNREFUSED\) geldi$/,
    );
  });

  it("koruma anahtarı http adresine verilse bile gönderilmez (L-1)", async () => {
    const seen: (string | undefined)[] = [];
    const base = await serve((path, count, req) => {
      seen.push(
        req.headers["x-vercel-protection-bypass"] as string | undefined,
      );
      return healthy(path, count, req);
    });
    await checkSite(base, { requests: 1 });
    await checkSite(base, { requests: 1, bypassSecret: "deneme-anahtari" });
    expect(seen).toEqual(Array(8).fill(undefined));
  });

  it("koruma anahtarı başlığı yalnız https adresinde ve anahtar verildiğinde eklenir", () => {
    expect(bypassHeaders("https://ornek.vercel.app/blog/x", "anahtar")).toEqual(
      { "x-vercel-protection-bypass": "anahtar" },
    );
    expect(bypassHeaders("https://ornek.vercel.app/blog/x", undefined)).toEqual(
      {},
    );
    expect(bypassHeaders("http://ornek.vercel.app/blog/x", "anahtar")).toEqual(
      {},
    );
  });
});
