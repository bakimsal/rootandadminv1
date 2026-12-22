import { describe, expect, it } from "vitest";
import { MAX_MEDIA_BYTES, readBoundedBytes } from "./read-stream";
import { detectMediaType } from "./sniff-type";
import {
  isValidUuid,
  sanitizeDisplayName,
  validateAltText,
  validateMediaBaseUrl,
} from "./validation";

const encoder = new TextEncoder();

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
          '\uFEFF<?xml version="1.0" encoding="UTF-8"?><!-- yorum -->\n<svg viewBox="0 0 10 10"></svg>',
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
