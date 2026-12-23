import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { afterEach, describe, expect, it } from "vitest";
import {
  createLocalMediaStorage,
  createMediaStorageFromEnv,
  createR2MediaStorage,
  generateStorageKey,
  isValidStorageKey,
  type S3ClientLike,
} from "./storage";

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "rootandadmin-media-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

describe("medya depo anahtarı üretimi (AC-6)", () => {
  it("yalnız doğrulanan türden uzantı türetir ve rastgele kaynağı dışarıdan alabilir", () => {
    const key = generateStorageKey("PNG", () => "sabit-anahtar-01");
    expect(key).toBe("sabit-anahtar-01.png");
    expect(isValidStorageKey(key)).toBe(true);

    const svgKey = generateStorageKey("SVG");
    expect(svgKey).toMatch(/^[a-f0-9]{32}\.svg$/);
    expect(isValidStorageKey(svgKey)).toBe(true);
  });

  it("yol geçişi veya bilinmeyen uzantılı anahtarları reddeder", () => {
    for (const invalid of [
      "../gizli.png",
      "klasor/dosya.png",
      "dosya.html",
      "dosya.png.exe",
      ".png",
      "BUYUK.png",
    ]) {
      expect(isValidStorageKey(invalid), invalid).toBe(false);
    }
  });
});

describe("yerel medya depo bağdaştırıcısı (AC-6, AC-9, AC-10)", () => {
  it("dosyayı kaydeder, ayrı taban adresten URL üretir ve kalıcı olarak siler", async () => {
    const rootDir = await makeTempDir();
    const storageResult = createLocalMediaStorage({
      rootDir,
      publicBaseUrl: "http://localhost:3001/medya/",
    });
    expect(storageResult.ok).toBe(true);
    if (!storageResult.ok) return;

    const storage = storageResult.value;
    const key = "ornek-gorsel-123.webp";
    const payload = new Uint8Array([82, 73, 70, 70]);

    const putResult = await storage.put({
      key,
      bytes: payload,
      mimeType: "image/webp",
    });
    expect(putResult).toEqual({
      ok: true,
      value: { url: "http://localhost:3001/medya/ornek-gorsel-123.webp" },
    });
    expect(storage.urlFor(key)).toEqual({
      ok: true,
      value: "http://localhost:3001/medya/ornek-gorsel-123.webp",
    });

    const saved = await readFile(path.join(rootDir, key));
    expect(new Uint8Array(saved)).toEqual(payload);

    const deleteResult = await storage.delete(key);
    expect(deleteResult).toEqual({ ok: true, value: undefined });

    await expect(access(path.join(rootDir, key))).rejects.toThrow();
    // İkinci silme hata fırlatmaz.
    await expect(storage.delete(key)).resolves.toEqual({
      ok: true,
      value: undefined,
    });
  });

  it("kök klasör dışına çıkan (../) veya geçersiz anahtarları reddeder (D-8, AC-10)", async () => {
    const rootDir = await makeTempDir();
    const storageResult = createLocalMediaStorage({
      rootDir,
      publicBaseUrl: "http://localhost:3001/medya",
    });
    expect(storageResult.ok).toBe(true);
    if (!storageResult.ok) return;

    const storage = storageResult.value;
    for (const badKey of ["../disari.png", "..\\disari.png", "alt/ic.png"]) {
      const putRes = await storage.put({
        key: badKey,
        bytes: new Uint8Array([1, 2, 3]),
        mimeType: "image/png",
      });
      expect(putRes.ok, badKey).toBe(false);
      expect((await storage.delete(badKey)).ok, badKey).toBe(false);
      expect(storage.urlFor(badKey).ok, badKey).toBe(false);
    }
  });
});

describe("uzak (Cloudflare R2) medya depo bağdaştırıcısı (AC-10, SA-3)", () => {
  it("site ana alan adıyla aynı olan veya https olmayan medya taban adresini reddeder", () => {
    const commands: unknown[] = [];
    const fakeClient: S3ClientLike = {
      async send(cmd) {
        commands.push(cmd);
        return {};
      },
    };

    const sameDomain = createR2MediaStorage({
      bucket: "medya-kovasi",
      publicBaseUrl: "https://rootandadmin.com/medya",
      siteUrl: "https://rootandadmin.com",
      client: fakeClient,
    });
    expect(sameDomain.ok).toBe(false);
    if (!sameDomain.ok) {
      expect(sameDomain.error.code).toBe("VALIDATION");
    }

    const insecureHttp = createR2MediaStorage({
      bucket: "medya-kovasi",
      publicBaseUrl: "http://medya.rootandadmin.com",
      siteUrl: "https://rootandadmin.com",
      client: fakeClient,
    });
    expect(insecureHttp.ok).toBe(false);

    const missingSite = createR2MediaStorage({
      bucket: "medya-kovasi",
      publicBaseUrl: "https://medya.rootandadmin.com",
      siteUrl: "",
      client: fakeClient,
    });
    expect(missingSite.ok).toBe(false);
  });

  it("ayrı medya alan adıyla kaydetme, URL üretme ve silme komutlarını doğru gönderir ve iç hata sızdırmaz", async () => {
    const sentCommands: (PutObjectCommand | DeleteObjectCommand)[] = [];
    let shouldFail = false;
    const fakeClient: S3ClientLike = {
      async send(cmd) {
        if (shouldFail) {
          throw new Error(
            "GizliBaglantiHatasi: https://gizli-hesap.r2.cloudflarestorage.com",
          );
        }
        sentCommands.push(cmd);
        return {};
      },
    };

    const storageResult = createR2MediaStorage({
      bucket: "medya-kovasi",
      publicBaseUrl: "https://medya.rootandadmin.com/",
      siteUrl: "https://rootandadmin.com",
      client: fakeClient,
    });
    expect(storageResult.ok).toBe(true);
    if (!storageResult.ok) return;

    const storage = storageResult.value;
    const bytes = new Uint8Array([1, 2, 3, 4]);
    const putRes = await storage.put({
      key: "a1b2c3d4.png",
      bytes,
      mimeType: "image/png",
    });

    expect(putRes).toEqual({
      ok: true,
      value: { url: "https://medya.rootandadmin.com/a1b2c3d4.png" },
    });
    expect(sentCommands[0]).toBeInstanceOf(PutObjectCommand);
    expect(sentCommands[0].input).toMatchObject({
      Bucket: "medya-kovasi",
      Key: "a1b2c3d4.png",
      ContentType: "image/png",
      CacheControl: "public, max-age=31536000, immutable",
    });

    const delRes = await storage.delete("a1b2c3d4.png");
    expect(delRes).toEqual({ ok: true, value: undefined });
    expect(sentCommands[1]).toBeInstanceOf(DeleteObjectCommand);
    expect(sentCommands[1].input).toEqual({
      Bucket: "medya-kovasi",
      Key: "a1b2c3d4.png",
    });

    shouldFail = true;
    const failedPut = await storage.put({
      key: "a1b2c3d4.png",
      bytes,
      mimeType: "image/png",
    });
    expect(failedPut.ok).toBe(false);
    if (!failedPut.ok) {
      expect(failedPut.error.code).toBe("STORAGE_ERROR");
      expect(failedPut.error.message).not.toContain("r2.cloudflarestorage.com");
      expect(failedPut.error.message).not.toContain("gizli-hesap");
    }
  });
});

describe("ortam değişkenlerinden medya deposu seçimi (review L-1)", () => {
  it("Vercel ortamında MEDIA_STORAGE tanımlı değilse local seçmez ve hata döner", () => {
    const missingOnVercel = createMediaStorageFromEnv({
      NODE_ENV: "production",
      VERCEL: "1",
    });
    expect(missingOnVercel.ok).toBe(false);
    if (!missingOnVercel.ok) {
      expect(missingOnVercel.error.code).toBe("VALIDATION");
    }

    const blankOnVercel = createMediaStorageFromEnv({
      NODE_ENV: "production",
      VERCEL: "1",
      MEDIA_STORAGE: "   ",
    });
    expect(blankOnVercel.ok).toBe(false);

    const localDevDefault = createMediaStorageFromEnv({
      NODE_ENV: "test",
    });
    expect(localDevDefault.ok).toBe(true);
  });
});
