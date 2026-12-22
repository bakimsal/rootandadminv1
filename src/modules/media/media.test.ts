import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { PrismaClient } from "../db";
import {
  deleteMedia,
  getMediaById,
  getMediaDetail,
  icerikSilindi,
  kullanimlariGuncelle,
  medyaGetir,
  replaceContentMediaUsages,
  clearContentMediaUsages,
  updateMediaAltText,
  uploadMedia,
  type MediaStorage,
} from "./index";
import { err, ok } from "./result";

function createUnreachableDb(): PrismaClient {
  return new Proxy({} as PrismaClient, {
    get() {
      throw new Error("Geçersiz UUID ile veritabanına sorgu atılmamalıydı.");
    },
  });
}

const dummyStorage: MediaStorage = {
  async put() {
    return ok({ url: "http://localhost:3001/medya/ornek.png" });
  },
  async delete() {
    return ok(undefined);
  },
  urlFor(key) {
    return ok(`http://localhost:3001/medya/${key}`);
  },
};

describe("K-7 medya sözleşmesi ve geçersiz kimlik savunması (D-9, AC-7, AC-8)", () => {
  it("geçersiz kimliklerde veritabanına gitmeden boş veya bulunamadı sonucu döner", async () => {
    await expect(medyaGetir("yok")).resolves.toBeNull();
    await expect(kullanimlariGuncelle("i", ["m"])).resolves.toBeUndefined();
    await expect(icerikSilindi("i")).resolves.toBeUndefined();

    const deps = { db: createUnreachableDb(), storage: dummyStorage };
    await expect(getMediaById(deps, "gecersiz-uuid")).resolves.toBeNull();
    await expect(getMediaDetail(deps, "../gizli")).resolves.toBeNull();
    await expect(
      replaceContentMediaUsages(deps, "gecersiz-icerik", ["m"]),
    ).resolves.toBeUndefined();
    await expect(
      clearContentMediaUsages(deps, "gecersiz-icerik"),
    ).resolves.toBeUndefined();

    const altRes = await updateMediaAltText(deps, "gecersiz-uuid", "Açıklama");
    expect(altRes).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "Medya kaydı bulunamadı." },
    });

    const delRes = await deleteMedia(deps, "gecersiz-uuid");
    expect(delRes).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "Medya kaydı bulunamadı." },
    });
  });

  it("iç veritabanı veya depolama hatalarında dosya yolu, bağlantı bilgisi veya yığın izi sızdırmaz (AC-7)", async () => {
    const validPng = await sharp({
      create: {
        width: 8,
        height: 8,
        channels: 3,
        background: { r: 20, g: 40, b: 80 },
      },
    })
      .png()
      .toBuffer();

    const deletedKeys: string[] = [];
    const trackingStorage: MediaStorage = {
      async put({ key }) {
        return ok({ url: `https://medya.rootandadmin.com/${key}` });
      },
      async delete(key) {
        deletedKeys.push(key);
        return ok(undefined);
      },
      urlFor(key) {
        return ok(`https://medya.rootandadmin.com/${key}`);
      },
    };

    const failingDb = {
      mediaAsset: {
        async create() {
          throw new Error(
            "PrismaClientKnownRequestError: connect ECONNREFUSED postgresql://admin:GizliSifre@10.0.0.12:5432/prod at /var/app/src/modules/media/service.ts:120",
          );
        },
      },
    } as unknown as PrismaClient;

    const uploadRes = await uploadMedia(
      {
        db: failingDb,
        storage: trackingStorage,
        generateId: () => "yetim-adayi-01",
      },
      {
        file: new Uint8Array(validPng),
        fileName: "kapak.png",
      },
    );

    expect(uploadRes.ok).toBe(false);
    expect(deletedKeys).toEqual(["yetim-adayi-01.png"]);
    if (!uploadRes.ok) {
      expect(uploadRes.error.code).toBe("STORAGE_ERROR");
      expect(uploadRes.error.message).not.toContain("postgresql://");
      expect(uploadRes.error.message).not.toContain("GizliSifre");
      expect(uploadRes.error.message).not.toContain("/var/app");
      expect(uploadRes.error.message).not.toContain("Prisma");
    }

    const storageFailResult = await uploadMedia(
      {
        db: createUnreachableDb(),
        storage: {
          ...dummyStorage,
          async put() {
            return err("STORAGE_ERROR", "Medya dosyası depoya kaydedilemedi.");
          },
        },
      },
      {
        file: new Uint8Array(validPng),
        fileName: "kapak.png",
      },
    );
    expect(storageFailResult).toEqual({
      ok: false,
      error: {
        code: "STORAGE_ERROR",
        message: "Medya dosyası depoya kaydedilemedi.",
      },
    });
  });
});
