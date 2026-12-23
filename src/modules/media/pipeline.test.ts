import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { processRasterImage } from "./process-raster";
import { MAX_MEDIA_BYTES, readBoundedBytes } from "./read-stream";
import { sanitizeSvg } from "./sanitize-svg";
import { detectMediaType } from "./sniff-type";
import {
  isValidUuid,
  sanitizeDisplayName,
  validateAltText,
  validateMediaBaseUrl,
} from "./validation";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

describe("boyut sınırlı okuma (AC-3)", () => {
  it("geçerli boyuttaki baytları döndürür", async () => {
    const input = new Uint8Array([1, 2, 3, 4]);
    const result = await readBoundedBytes(input);
    expect(result).toEqual({ ok: true, value: input });
  });

  it("0 baytlık boş dosyayı ve boş akışı reddeder", async () => {
    const emptyBytes = await readBoundedBytes(new Uint8Array(0));
    expect(emptyBytes.ok).toBe(false);

    const emptyStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.close();
      },
    });
    const streamResult = await readBoundedBytes(emptyStream);
    expect(streamResult.ok).toBe(false);
  });

  it("5 MiB sınırını tam sınırda kabul eder, 1 bayt fazlasında reddeder", async () => {
    const exact = await readBoundedBytes(new Uint8Array(MAX_MEDIA_BYTES));
    expect(exact.ok).toBe(true);

    const over = await readBoundedBytes(new Uint8Array(MAX_MEDIA_BYTES + 1));
    expect(over.ok).toBe(false);
    if (!over.ok) {
      expect(over.error.code).toBe("VALIDATION");
      expect(over.error.message).toContain("5 MB");
    }
  });

  it("5 MiB aşılınca ReadableStream ve AsyncIterable akışlarını tamamını okumadan durdurur", async () => {
    let pulledChunks = 0;
    let cancelled = false;
    const chunkSize = 1024 * 1024; // 1 MiB
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulledChunks++;
        if (pulledChunks > 20) {
          controller.close();
          return;
        }
        controller.enqueue(new Uint8Array(chunkSize));
      },
      cancel() {
        cancelled = true;
      },
    });

    const streamResult = await readBoundedBytes(stream);
    expect(streamResult.ok).toBe(false);
    expect(cancelled).toBe(true);
    expect(pulledChunks).toBe(6);

    let yieldedChunks = 0;
    async function* hugeGenerator() {
      while (yieldedChunks < 20) {
        yieldedChunks++;
        yield new Uint8Array(chunkSize);
      }
    }

    const iterResult = await readBoundedBytes(hugeGenerator());
    expect(iterResult.ok).toBe(false);
    expect(yieldedChunks).toBe(6);
  });
});

describe("ilk baytlardan medya türü tespiti (AC-1, AC-2)", () => {
  it("PNG, JPG, WEBP ve kök <svg> baytlarını tanır", () => {
    expect(
      detectMediaType(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
      ),
    ).toBe("PNG");
    expect(
      detectMediaType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])),
    ).toBe("JPG");
    expect(
      detectMediaType(encoder.encode("RIFF\x24\x00\x00\x00WEBPVP8 ")),
    ).toBe("WEBP");
    expect(
      detectMediaType(
        encoder.encode(
          '\uFEFF<?xml version="1.0" encoding="UTF-8"?><!-- yorum -->\n<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
        ),
      ),
    ).toBe("SVG");
  });

  it("HTML, metin, PDF, GIF, ELF, UTF-16 BOM ve içinde <svg> geçen HTML'i reddeder", () => {
    const invalidPayloads = [
      new Uint8Array(0),
      encoder.encode("<!DOCTYPE html><html><body><svg></svg></body></html>"),
      encoder.encode(
        "<html><body><svg viewBox='0 0 10 10'></svg></body></html>",
      ),
      encoder.encode("<!DOCTYPE svg PUBLIC '-//W3C//DTD SVG 1.1//EN'><svg/>"),
      encoder.encode("GIF89a\x01\x00\x01\x00"),
      encoder.encode("%PDF-1.7\n"),
      encoder.encode("\x7fELF\x02\x01\x01"),
      encoder.encode("merhaba dünya"),
      new Uint8Array([
        0xfe, 0xff, 0x00, 0x3c, 0x00, 0x73, 0x00, 0x76, 0x00, 0x67,
      ]),
      new Uint8Array([0x3c, 0x73, 0x76, 0x67, 0x00, 0x3e]),
    ];

    for (const payload of invalidPayloads) {
      expect(detectMediaType(payload)).toBeNull();
    }
  });
});

describe("raster görsellerin yeniden kodlanması ve EXIF silinmesi (AC-1, AC-2, AC-3)", () => {
  it("PNG, JPG ve WEBP görselleri kendi biçiminde yeniden kodlar ve EXIF/konum üst verilerini siler", async () => {
    const jpgWithExif = await sharp({
      create: {
        width: 24,
        height: 16,
        channels: 3,
        background: { r: 20, g: 120, b: 220 },
      },
    })
      .withExif({
        IFD0: {
          Artist: "GizliKonumYazari",
          ImageDescription: "GPS-Konum-Bilgisi-41.0082",
        },
      })
      .jpeg()
      .toBuffer();

    expect(Buffer.from(jpgWithExif).toString("latin1")).toContain(
      "GizliKonumYazari",
    );

    const jpgResult = await processRasterImage(
      new Uint8Array(jpgWithExif),
      "JPG",
    );
    expect(jpgResult.ok).toBe(true);
    if (!jpgResult.ok) return;

    expect(jpgResult.value.mediaType).toBe("JPG");
    expect(jpgResult.value.mimeType).toBe("image/jpeg");
    expect(jpgResult.value.extension).toBe("jpg");
    expect(jpgResult.value.width).toBe(24);
    expect(jpgResult.value.height).toBe(16);
    expect(Buffer.from(jpgResult.value.bytes).toString("latin1")).not.toContain(
      "GizliKonumYazari",
    );
    expect(Buffer.from(jpgResult.value.bytes).toString("latin1")).not.toContain(
      "GPS-Konum-Bilgisi",
    );
    const decodedMeta = await sharp(jpgResult.value.bytes).metadata();
    expect(decodedMeta.exif).toBeUndefined();

    const pngBuf = await sharp({
      create: {
        width: 12,
        height: 18,
        channels: 4,
        background: { r: 0, g: 200, b: 100, alpha: 0.5 },
      },
    })
      .png()
      .toBuffer();
    const pngResult = await processRasterImage(new Uint8Array(pngBuf), "PNG");
    expect(pngResult.ok).toBe(true);
    if (pngResult.ok) {
      expect(pngResult.value.mediaType).toBe("PNG");
      expect(pngResult.value.width).toBe(12);
      expect(pngResult.value.height).toBe(18);
    }

    const webpBuf = await sharp({
      create: {
        width: 30,
        height: 10,
        channels: 3,
        background: { r: 80, g: 40, b: 160 },
      },
    })
      .webp()
      .toBuffer();
    const webpResult = await processRasterImage(
      new Uint8Array(webpBuf),
      "WEBP",
    );
    expect(webpResult.ok).toBe(true);
    if (webpResult.ok) {
      expect(webpResult.value.mediaType).toBe("WEBP");
      expect(webpResult.value.width).toBe(30);
      expect(webpResult.value.height).toBe(10);
    }
  });

  it("bozuk görüntü verisini ve sihirli bayt uyuşmazlığını reddeder (AC-2)", async () => {
    const fakePng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xde, 0xad, 0xbe, 0xef,
    ]);
    const res = await processRasterImage(fakePng, "PNG");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe("VALIDATION");
      expect(res.error.message).not.toContain("/home/");
    }
  });

  it("8192 px kenar sınırını ve 40 MP piksel bombası sınırını aşan görselleri reddeder (AC-3)", async () => {
    const tooWidePng = await sharp({
      create: {
        width: 8193,
        height: 2,
        channels: 3,
        background: { r: 0, g: 0, b: 0 },
      },
    })
      .png()
      .toBuffer();

    const wideResult = await processRasterImage(
      new Uint8Array(tooWidePng),
      "PNG",
    );
    expect(wideResult.ok).toBe(false);

    // 7000 × 6000 = 42.000.000 piksel (> 40 MP), tek renk PNG olarak sadece birkaç KB yer kaplar.
    const pixelBombPng = await sharp({
      create: {
        width: 7000,
        height: 6000,
        channels: 3,
        background: { r: 0, g: 0, b: 0 },
      },
    })
      .png({ compressionLevel: 9 })
      .toBuffer();
    expect(pixelBombPng.byteLength).toBeLessThan(200_000);

    const bombResult = await processRasterImage(
      new Uint8Array(pixelBombPng),
      "PNG",
    );
    expect(bombResult.ok).toBe(false);
  });
});

describe("SVG temizliği ve doğrulaması (AC-4, AC-5)", () => {
  it("betik, foreignObject, animasyon, olay özniteliği, dış/data/kodlanmış javascript bağlantılarını çıkarır; çizimi ve #kimlik başvurusunu korur (AC-4)", () => {
    const dirtySvg = `<?xml version="1.0" encoding="UTF-8"?>
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 120 80" onload="alert(1)">
        <defs>
          <linearGradient id="vurgu"><stop offset="0%" stop-color="currentColor"/></linearGradient>
          <path id="sekil" d="M0 0 L10 10"/>
        </defs>
        <script>alert("xss")</script>
        <foreignObject width="50" height="50"><body xmlns="http://www.w3.org/1999/xhtml"><script>alert(2)</script></body></foreignObject>
        <animate attributeName="href" to="javascript:alert(3)"/>
        <set attributeName="onload" to="alert(4)"/>
        <a href="https://kullanim-disi.ornek.test"><text x="10" y="20">Baglanti</text></a>
        <image href="https://izleme.ornek.test/piksel.png" width="10" height="10"/>
        <feImage xlink:href="https://izleme.ornek.test/filtre.png"/>
        <use xlink:href="#sekil" onclick="alert(5)"/>
        <use href="java&#x09;script:alert(6)"/>
        <use href="data:image/svg+xml;base64,PHN2Zy8+"/>
        <use href="https://dis.ornek.test/s.svg#sekil"/>
        <use href="//dis.ornek.test/s.svg#sekil"/>
        <rect x="0" y="0" width="120" height="80" fill="url(#vurgu)" stroke="url(https://dis.ornek.test/#x)" onmouseover="alert(7)" style="opacity: 0.9; background: url(https://dis.ornek.test/a.png); fill: url('#vurgu')"/>
        <text x="5" y="15">Güvenli &amp; Temiz</text>
      </svg>`;

    const result = sanitizeSvg(encoder.encode(dirtySvg));
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.width).toBe(120);
    expect(result.value.height).toBe(80);
    expect(result.value.mimeType).toBe("image/svg+xml");

    const clean = decoder.decode(result.value.bytes);
    expect(clean).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(clean).toContain('<use href="#sekil"/>');
    expect(clean).not.toContain("<use/>");
    expect(clean).toContain('fill="url(#vurgu)"');
    expect(clean).toContain('style="opacity: 0.9; fill: url(#vurgu)"');
    expect(clean).toContain(">Güvenli &amp; Temiz</text>");

    const withoutSvgNs = clean.replace(
      'xmlns="http://www.w3.org/2000/svg"',
      "",
    );
    for (const forbidden of [
      "<script",
      "foreignObject",
      "<animate",
      "<set",
      "<a ",
      "<image",
      "feImage",
      "onload",
      "onclick",
      "onmouseover",
      "javascript",
      "data:",
      "http:",
      "https:",
      "//dis.ornek",
      "alert(",
    ]) {
      expect(withoutSvgNs).not.toContain(forbidden);
    }
  });

  it("sunum özniteliklerinde CSS ters eğik çizgi ve yorum kaçışlarıyla gizlenmiş dış url başvurularını çıkarır (AC-4, review M-1)", () => {
    const escapedSvg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">',
      String.raw`<rect width="40" height="40" fill="u\72l(\68ttps\3a\2f\2fdis.ornek.test/iz)" mask="u/*yorum*/rl(#maske)" clip-path="u\000072l(#kes)" marker-end="\75rl(\2f\2fdis.ornek.test/ok)"/>`,
      "</svg>",
    ].join("");

    const result = sanitizeSvg(encoder.encode(escapedSvg));
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const clean = decoder.decode(result.value.bytes);
    expect(clean).toContain('<rect width="40" height="40"/>');
    expect(clean).not.toContain("fill=");
    expect(clean).not.toContain("mask=");
    expect(clean).not.toContain("clip-path=");
    expect(clean).not.toContain("marker-end=");
    expect(clean).not.toContain("\\");
    expect(clean).not.toContain("/*");
    expect(clean).not.toContain("dis.ornek.test");
  });

  it("bozuk XML, <!DOCTYPE>, <!ENTITY>, CDATA, yabancı xmlns, temizlik sonrası boş kalan ve boyutu olmayan SVG'yi reddeder (AC-5)", () => {
    const rejectedCases = [
      '<svg viewBox="0 0 10 10"><rect width="10" height="10">', // kapanmamış etiket
      '<svg viewBox=0><rect width="1" height="1"/></svg>', // tırnaksız öznitelik
      '<!DOCTYPE svg [<!ENTITY xxe "saldiri">]><svg viewBox="0 0 10 10"><text>&xxe;</text></svg>', // XXE / DOCTYPE
      '<?xml-stylesheet type="text/xsl" href="https://dis.test/x.xsl"?><svg viewBox="0 0 10 10"><rect width="1" height="1"/></svg>', // XSLT PI
      '<svg viewBox="0 0 10 10"><![CDATA[<script>alert(1)</script>]]></svg>', // CDATA
      '<svg xmlns="http://www.w3.org/1999/xhtml" viewBox="0 0 10 10"><rect width="1" height="1"/></svg>', // XHTML namespace
      '<svg viewBox="0 0 10 10"><script>alert(1)</script><foreignObject/></svg>', // temizlik sonrası boş
      '<svg><rect width="10" height="10"/></svg>', // width/height ve viewBox yok
      '<svg width="100%" height="100%"><rect width="10" height="10"/></svg>', // yalnız yüzde, viewBox yok
      '<svg viewBox="0 0 0 -10"><rect width="10" height="10"/></svg>', // pozitif olmayan viewBox
    ];

    for (const badSvg of rejectedCases) {
      const res = sanitizeSvg(encoder.encode(badSvg));
      expect(res.ok, badSvg).toBe(false);
    }
  });

  it("iç içe üstel <use> genişleme bombasını (10x9 kat) ve döngüsel #kimlik başvurularını reddeder, makul tekrar kullanımına izin verir (SA-3, review M-2)", () => {
    const layers: string[] = [
      '<g id="kat0">' + '<circle cx="1" cy="1" r="1"/>'.repeat(10) + "</g>",
    ];
    for (let i = 1; i <= 9; i++) {
      layers.push(
        `<g id="kat${i}">` + `<use href="#kat${i - 1}"/>`.repeat(10) + "</g>",
      );
    }
    const useBombSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${layers.join("")}</defs><use href="#kat9"/></svg>`;
    expect(encoder.encode(useBombSvg).byteLength).toBeLessThan(3_000);
    expect(sanitizeSvg(encoder.encode(useBombSvg)).ok).toBe(false);

    const cyclicCases = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><g id="kendi"><use href="#kendi"/></g></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><g id="bir"><use href="#iki"/></g><g id="iki"><use href="#bir"/></g></defs><use href="#bir"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><mask id="maske"><rect width="10" height="10" mask="url(#maske)"/></mask></defs><rect width="10" height="10" mask="url(#maske)"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><g id="ayni"><rect width="1" height="1"/></g><g id="ayni"><circle r="1"/></g></defs><use href="#ayni"/></svg>',
    ];
    for (const cyclic of cyclicCases) {
      expect(sanitizeSvg(encoder.encode(cyclic)).ok, cyclic).toBe(false);
    }

    const reasonableReuseSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><g id="ikon"><circle cx="5" cy="5" r="4"/><rect width="2" height="2"/></g></defs>' +
      '<use href="#ikon"/>'.repeat(25) +
      "</svg>";
    expect(sanitizeSvg(encoder.encode(reasonableReuseSvg)).ok).toBe(true);
  });

  it("radialGradient ve filtre öğelerinin baseFrequency, radius, scale, tableValues, fx, fy gibi zararsız özniteliklerini korur (AC-4, review L-2)", () => {
    const richFilterSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <radialGradient id="isik" cx="0.5" cy="0.5" r="0.5" fx="0.25" fy="0.25" fr="0.05">
          <stop offset="0%" stop-color="currentColor"/>
        </radialGradient>
        <filter id="doku" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="2" stitchTiles="stitch" result="gurultu"/>
          <feMorphology in="SourceGraphic" operator="dilate" radius="2" result="kalin"/>
          <feDisplacementMap in="kalin" in2="gurultu" scale="12" xChannelSelector="R" yChannelSelector="G" result="kaymis"/>
          <feComponentTransfer in="kaymis">
            <feFuncR type="table" tableValues="0 0.5 1"/>
          </feComponentTransfer>
        </filter>
      </defs>
      <circle cx="60" cy="60" r="50" pathLength="100" fill="url(#isik)" filter="url(#doku)"/>
    </svg>`;

    const result = sanitizeSvg(encoder.encode(richFilterSvg));
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const clean = decoder.decode(result.value.bytes);
    for (const expectedAttr of [
      'fx="0.25"',
      'fy="0.25"',
      'fr="0.05"',
      'color-interpolation-filters="sRGB"',
      'baseFrequency="0.02"',
      'numOctaves="3"',
      'seed="2"',
      'stitchTiles="stitch"',
      'radius="2"',
      'scale="12"',
      'xChannelSelector="R"',
      'yChannelSelector="G"',
      'tableValues="0 0.5 1"',
      'pathLength="100"',
    ]) {
      expect(clean).toContain(expectedAttr);
    }
  });
});

describe("görünen ad, alternatif metin ve medya adresi doğrulaması (AC-6, AC-7, AC-10)", () => {
  it("yol geçişlerini ve kontrol karakterlerini görünen addan temizler", () => {
    expect(sanitizeDisplayName("../../gizli/kapak.png")).toEqual({
      ok: true,
      value: "kapak.png",
    });
    expect(
      sanitizeDisplayName("C:\\Users\\yazar\\diyagram\u0000\u202e.svg"),
    ).toEqual({
      ok: true,
      value: "diyagram.svg",
    });
  });

  it("boş kalan veya 200 karakteri aşan görünen adı ve 500 karakteri aşan alternatif metni reddeder", () => {
    expect(sanitizeDisplayName("../").ok).toBe(false);
    expect(sanitizeDisplayName("..").ok).toBe(false);
    expect(sanitizeDisplayName("\u0000\u0007   ").ok).toBe(false);
    expect(sanitizeDisplayName(`${"a".repeat(197)}.png`).ok).toBe(false);
    expect(sanitizeDisplayName(`${"a".repeat(196)}.png`).ok).toBe(true);

    expect(validateAltText(undefined)).toEqual({ ok: true, value: "" });
    expect(validateAltText("a".repeat(500)).ok).toBe(true);
    expect(validateAltText("a".repeat(501)).ok).toBe(false);
    expect(validateAltText("geçersiz\u0000metin").ok).toBe(false);
  });

  it("UUID biçimini ve ayrı medya alan adı kuralını doğrular", () => {
    expect(isValidUuid("0193a5e0-7c3b-7000-8000-112233445566")).toBe(true);
    expect(isValidUuid("yok")).toBe(false);

    expect(
      validateMediaBaseUrl("https://medya.rootandadmin.com/", {
        siteUrl: "https://rootandadmin.com",
        requireHttps: true,
      }),
    ).toEqual({ ok: true, value: "https://medya.rootandadmin.com" });

    const sameHost = validateMediaBaseUrl("https://rootandadmin.com/medya", {
      siteUrl: "https://rootandadmin.com",
      requireHttps: true,
    });
    expect(sameHost.ok).toBe(false);

    expect(
      validateMediaBaseUrl("http://medya.rootandadmin.com", {
        requireHttps: true,
      }).ok,
    ).toBe(false);
  });
});
