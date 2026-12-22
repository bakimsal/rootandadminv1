import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  inject,
  it,
} from "vitest";
import { createPrismaClient, getPrisma, type PrismaClient } from "../db";
import {
  clearContentMediaUsages,
  createLocalMediaStorage,
  deleteMedia,
  getMediaById,
  getMediaDetail,
  icerikSilindi,
  kullanimlariGuncelle,
  listMedia,
  medyaGetir,
  replaceContentMediaUsages,
  updateMediaAltText,
  uploadMedia,
  type MediaServiceDeps,
} from "./index";

const databaseUrl = inject("databaseUrl");
const prisma: PrismaClient = createPrismaClient(databaseUrl);

const CONTENT_1 = "0193f000-0000-7000-8000-000000000101";
const CONTENT_2 = "0193f000-0000-7000-8000-000000000102";
const MISSING_UUID = "0193f000-0000-7000-8000-999999999999";

const tempDirs: string[] = [];

async function createTestDeps(options?: {
  now?: () => Date;
  generateId?: () => string;
  db?: PrismaClient;
}): Promise<{ deps: MediaServiceDeps; rootDir: string }> {
  const rootDir = await mkdtemp(
    path.join(os.tmpdir(), "rootandadmin-media-int-"),
  );
  tempDirs.push(rootDir);

  const storageResult = createLocalMediaStorage({
    rootDir,
    publicBaseUrl: "http://localhost:3001/medya",
  });
  if (!storageResult.ok) {
    throw new Error(storageResult.error.message);
  }

  return {
    rootDir,
    deps: {
      db: options?.db ?? prisma,
      storage: storageResult.value,
      now: options?.now,
      generateId: options?.generateId,
    },
  };
}

async function makePngBytes(width = 32, height = 24): Promise<Uint8Array> {
  const buf = await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 30, g: 90, b: 160 },
    },
  })
    .png()
    .toBuffer();
  return new Uint8Array(buf);
}

async function makeExifJpegBytes(width = 40, height = 30): Promise<Uint8Array> {
  const buf = await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 120, g: 60, b: 40 },
    },
  })
    .withExif({
      IFD0: {
        Artist: "Gizli Kamera Sahibi",
        Make: "TestKamera",
      },
    })
    .jpeg()
    .toBuffer();
  return new Uint8Array(buf);
}

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE media_usages, media_assets`;
});

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

afterAll(async () => {
  await prisma.$disconnect();
  if (process.env.DATABASE_URL === databaseUrl) {
    await getPrisma().$disconnect();
  }
});

describe("medya servisi uçtan uca entegrasyon (spec 0200)", () => {
  it("PNG, EXIF'li JPG ve SVG dosyalarını temizleyip rastgele anahtarla kaydeder (AC-1, AC-4, AC-6)", async () => {
    let counter = 0;
    const { deps, rootDir } = await createTestDeps({
      now: () => new Date("2026-12-22T12:00:00.000Z"),
      generateId: () => `sabit-kimlik-${++counter}`,
    });

    // Uzantısı .txt olsa bile PNG baytlarından tespit edilir, yol geçişi görünen addan temizlenir.
    const pngRes = await uploadMedia(deps, {
      file: await makePngBytes(48, 36),
      fileName: "../../gizli/\u0007kapak-gorseli.txt",
    });
    expect(pngRes.ok).toBe(true);
    if (!pngRes.ok) return;

    expect(pngRes.value).toMatchObject({
      storageKey: "sabit-kimlik-1.png",
      displayName: "kapak-gorseli.txt",
      altText: "",
      url: "http://localhost:3001/medya/sabit-kimlik-1.png",
      mediaType: "PNG",
      mimeType: "image/png",
      width: 48,
      height: 36,
      usageCount: 0,
    });

    // EXIF'li JPG depoya yazıldığında üst verileri tamamen silinmiş olmalıdır.
    const jpgRes = await uploadMedia(deps, {
      file: await makeExifJpegBytes(60, 40),
      fileName: "konumlu-foto.jpg",
      altText: "Sunucu odası görünümü",
    });
    expect(jpgRes.ok).toBe(true);
    if (!jpgRes.ok) return;

    const storedJpg = await readFile(
      path.join(rootDir, jpgRes.value.storageKey),
    );
    const storedMeta = await sharp(storedJpg).metadata();
    expect(storedMeta.exif).toBeUndefined();
    expect(Buffer.from(storedJpg).toString("utf8")).not.toContain(
      "Gizli Kamera Sahibi",
    );

    // SVG içindeki <script> ve olay öznitelikleri depoya yazılmadan temizlenir.
    const dirtySvg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" onload="alert(1)"><defs><circle id="nokta" cx="20" cy="20" r="10"/></defs><script>alert(1)</script><use href="#nokta" fill="currentColor"/></svg>',
    );
    const svgRes = await uploadMedia(deps, {
      file: dirtySvg,
      fileName: "sema.svg",
    });
    expect(svgRes.ok).toBe(true);
    if (!svgRes.ok) return;

    expect(svgRes.value).toMatchObject({
      storageKey: "sabit-kimlik-3.svg",
      width: 120,
      height: 80,
      mimeType: "image/svg+xml",
    });
    const storedSvg = await readFile(
      path.join(rootDir, svgRes.value.storageKey),
      "utf8",
    );
    expect(storedSvg).not.toContain("<script");
    expect(storedSvg).not.toContain("onload");
    expect(storedSvg).toContain('href="#nokta"');
  });

  it("medyaları en yeniden eskiye listeler, tekil getirir ve alternatif metni günceller (AC-6, AC-7)", async () => {
    let currentNow = new Date("2026-12-22T09:00:00.000Z");
    const { deps } = await createTestDeps({
      now: () => currentNow,
    });

    const olderRes = await uploadMedia(deps, {
      file: await makePngBytes(16, 16),
      fileName: "eski.png",
    });
    currentNow = new Date("2026-12-22T10:30:00.000Z");
    const newerRes = await uploadMedia(deps, {
      file: await makePngBytes(24, 24),
      fileName: "yeni.png",
      altText: "İlk açıklama",
    });
    expect(olderRes.ok && newerRes.ok).toBe(true);
    if (!olderRes.ok || !newerRes.ok) return;

    const listed = await listMedia(deps);
    expect(listed.map((item) => item.id)).toEqual([
      newerRes.value.id,
      olderRes.value.id,
    ]);

    const contractItem = await getMediaById(deps, newerRes.value.id);
    expect(contractItem).toEqual({
      id: newerRes.value.id,
      ad: "yeni.png",
      url: newerRes.value.url,
      altMetin: "İlk açıklama",
      genislik: 24,
      yukseklik: 24,
      tur: "image/png",
    });

    // Geçersiz ve var olmayan kimliklerde hata fırlatmadan null / NOT_FOUND döner.
    await expect(getMediaById(deps, "gecersiz-kimlik")).resolves.toBeNull();
    await expect(getMediaById(deps, MISSING_UUID)).resolves.toBeNull();
    await expect(getMediaDetail(deps, "gecersiz-kimlik")).resolves.toBeNull();
    await expect(getMediaDetail(deps, MISSING_UUID)).resolves.toBeNull();

    const updatedRes = await updateMediaAltText(
      deps,
      newerRes.value.id,
      "Güncellenmiş açıklama",
    );
    expect(updatedRes.ok).toBe(true);
    if (updatedRes.ok) {
      expect(updatedRes.value.altText).toBe("Güncellenmiş açıklama");
    }

    const tooLongAlt = await updateMediaAltText(
      deps,
      newerRes.value.id,
      "a".repeat(501),
    );
    expect(tooLongAlt.ok).toBe(false);
    if (!tooLongAlt.ok) {
      expect(tooLongAlt.error.code).toBe("VALIDATION");
    }

    const missingAltUpdate = await updateMediaAltText(
      deps,
      MISSING_UUID,
      "Açıklama",
    );
    expect(missingAltUpdate).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "Medya kaydı bulunamadı." },
    });
  });

  it("kullanım sayacını mükerrer kimlikleri tekilleştirerek izler ve K-7 giriş fonksiyonlarını çalıştırır (AC-8)", async () => {
    const { deps, rootDir } = await createTestDeps();

    const prevDbUrl = process.env.DATABASE_URL;
    const prevStorage = process.env.MEDIA_STORAGE;
    const prevLocalDir = process.env.MEDIA_LOCAL_DIR;
    const prevBaseUrl = process.env.MEDIA_PUBLIC_BASE_URL;

    process.env.DATABASE_URL = databaseUrl;
    process.env.MEDIA_STORAGE = "local";
    process.env.MEDIA_LOCAL_DIR = rootDir;
    process.env.MEDIA_PUBLIC_BASE_URL = "http://localhost:3001/medya";

    try {
      const m1Res = await uploadMedia(deps, {
        file: await makePngBytes(20, 20),
        fileName: "birinci.png",
      });
      const m2Res = await uploadMedia(deps, {
        file: await makePngBytes(20, 20),
        fileName: "ikinci.png",
      });
      expect(m1Res.ok && m2Res.ok).toBe(true);
      if (!m1Res.ok || !m2Res.ok) return;

      const m1 = m1Res.value.id;
      const m2 = m2Res.value.id;

      // Aynı içerikte m1 iki kez geçse de tekil içerik sayısı 1 olmalı; var olmayan ve geçersiz kimlikler yoksayılmalı.
      await kullanimlariGuncelle(CONTENT_1, [
        m1,
        m1,
        m2,
        MISSING_UUID,
        "gecersiz-kimlik",
      ]);
      await kullanimlariGuncelle(CONTENT_2, [m1]);

      expect((await getMediaDetail(deps, m1))?.usageCount).toBe(2);
      expect((await getMediaDetail(deps, m2))?.usageCount).toBe(1);
      await expect(medyaGetir(m1)).resolves.toMatchObject({
        id: m1,
        ad: "birinci.png",
      });

      // İçerik 1'den m1 çıkarıldığında sayacı 1'e düşer.
      await replaceContentMediaUsages(deps, CONTENT_1, [m2]);
      expect((await getMediaDetail(deps, m1))?.usageCount).toBe(1);
      expect((await getMediaDetail(deps, m2))?.usageCount).toBe(1);

      // İçerik 2 silindiğinde bütün bağları temizlenir.
      await icerikSilindi(CONTENT_2);
      expect((await getMediaDetail(deps, m1))?.usageCount).toBe(0);

      // Kaydı olmayan içerikte icerikSilindi hata fırlatmaz.
      await expect(icerikSilindi(MISSING_UUID)).resolves.toBeUndefined();
      await clearContentMediaUsages(deps, CONTENT_1);
      expect((await getMediaDetail(deps, m2))?.usageCount).toBe(0);
    } finally {
      if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevDbUrl;
      if (prevStorage === undefined) delete process.env.MEDIA_STORAGE;
      else process.env.MEDIA_STORAGE = prevStorage;
      if (prevLocalDir === undefined) delete process.env.MEDIA_LOCAL_DIR;
      else process.env.MEDIA_LOCAL_DIR = prevLocalDir;
      if (prevBaseUrl === undefined) delete process.env.MEDIA_PUBLIC_BASE_URL;
      else process.env.MEDIA_PUBLIC_BASE_URL = prevBaseUrl;
    }
  });

  it("kullanımda olan ve olmayan medyayı depodaki dosyasıyla birlikte kalıcı olarak siler (AC-9)", async () => {
    const { deps, rootDir } = await createTestDeps();

    const unusedRes = await uploadMedia(deps, {
      file: await makePngBytes(16, 16),
      fileName: "kullanilmayan.png",
    });
    const inUseRes = await uploadMedia(deps, {
      file: await makePngBytes(16, 16),
      fileName: "kullanilan.png",
    });
    expect(unusedRes.ok && inUseRes.ok).toBe(true);
    if (!unusedRes.ok || !inUseRes.ok) return;

    await replaceContentMediaUsages(deps, CONTENT_1, [inUseRes.value.id]);
    await replaceContentMediaUsages(deps, CONTENT_2, [inUseRes.value.id]);
    expect((await getMediaDetail(deps, inUseRes.value.id))?.usageCount).toBe(2);

    // Kullanımda olmayan medyanın silinmesi
    const delUnused = await deleteMedia(deps, unusedRes.value.id);
    expect(delUnused).toEqual({
      ok: true,
      value: { deletedId: unusedRes.value.id, previousUsageCount: 0 },
    });
    await expect(
      access(path.join(rootDir, unusedRes.value.storageKey)),
    ).rejects.toThrow();
    await expect(getMediaById(deps, unusedRes.value.id)).resolves.toBeNull();

    // Kullanımda olan medyanın silinmesi: kayıt, kullanım bağları ve dosya silinir; getMediaById null döner.
    const delInUse = await deleteMedia(deps, inUseRes.value.id);
    expect(delInUse).toEqual({
      ok: true,
      value: { deletedId: inUseRes.value.id, previousUsageCount: 2 },
    });
    await expect(
      access(path.join(rootDir, inUseRes.value.storageKey)),
    ).rejects.toThrow();
    await expect(getMediaById(deps, inUseRes.value.id)).resolves.toBeNull();
    expect(
      await prisma.mediaUsage.count({
        where: { mediaId: inUseRes.value.id },
      }),
    ).toBe(0);

    // Silinmiş medyayı tekrar silmek NOT_FOUND döner.
    await expect(deleteMedia(deps, inUseRes.value.id)).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "Medya kaydı bulunamadı." },
    });
  });

  it("veritabanı kaydı başarısız olursa depoya yazılmış yetim dosyayı geri siler (D-7, AC-9)", async () => {
    const failingDb = new Proxy(prisma, {
      get(target, prop, receiver) {
        if (prop === "mediaAsset") {
          return {
            ...target.mediaAsset,
            async create() {
              throw new Error("Benzersiz kısıt veya bağlantı hatası");
            },
          };
        }
        return Reflect.get(target, prop, receiver);
      },
    });

    const { deps, rootDir } = await createTestDeps({
      db: failingDb,
      generateId: () => "yetim-dosya-testi",
    });

    const res = await uploadMedia(deps, {
      file: await makePngBytes(20, 20),
      fileName: "yetim.png",
    });

    expect(res.ok).toBe(false);
    await expect(
      access(path.join(rootDir, "yetim-dosya-testi.png")),
    ).rejects.toThrow();
    expect(await prisma.mediaAsset.count()).toBe(0);
  });
});
