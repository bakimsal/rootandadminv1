import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createPrismaClient, PostStatus, PostType } from "../db";
import { gorunurIcerikSayisi } from "./ziyaretci-sorgulari";

const NOW = new Date("2026-06-15T09:00:00.000Z");
const PAST = new Date("2026-06-14T09:00:00.000Z");
const FUTURE = new Date("2026-06-22T09:00:00.000Z");

const prisma = createPrismaClient(inject("databaseUrl"));

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE posts`;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("ziyaretçi sorguları görünürlük koşulunu kullanır (spec 0007, AC-8)", () => {
  it.each([PostType.BLOG, PostType.NEWS])(
    "%s: yalnız yayında ya da zamanı gelmiş içerik sayılır, diğer tür karışmaz",
    async (type) => {
      const other = type === PostType.BLOG ? PostType.NEWS : PostType.BLOG;
      const post = (
        slug: string,
        status: PostStatus,
        publishedAt: Date | null,
      ) => ({ type, title: slug, slug, status, publishedAt });
      await prisma.post.createMany({
        data: [
          post("yayinda", PostStatus.PUBLISHED, PAST),
          post("zamani-geldi", PostStatus.SCHEDULED, NOW),
          post("taslak", PostStatus.DRAFT, null),
          post("tarihli-taslak", PostStatus.DRAFT, PAST),
          post("gelecek", PostStatus.SCHEDULED, FUTURE),
          post("tarihsiz", PostStatus.PUBLISHED, null),
          { ...post("diger-tur", PostStatus.PUBLISHED, PAST), type: other },
        ],
      });

      await expect(gorunurIcerikSayisi(prisma, type, NOW)).resolves.toBe(2);
    },
  );
});
