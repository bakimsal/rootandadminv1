import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import {
  createPrismaClient,
  PostStatus,
  PostType,
  type PrismaClient,
} from "../db";
import { seedExamplePosts } from "./seed";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-06-15T09:00:00.000Z");
const UUID_V7 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const prisma: PrismaClient = createPrismaClient(inject("databaseUrl"));

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE posts`;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("örnek içerik (spec 0002)", () => {
  it("örnek içerik sabit 'şimdi' ile beklenen üç kaydı üretir", async () => {
    await seedExamplePosts(prisma, NOW);

    const posts = await prisma.post.findMany({ orderBy: { slug: "asc" } });

    expect(posts.map((p) => [p.type, p.status, p.publishedAt])).toEqual([
      [PostType.BLOG, PostStatus.DRAFT, null],
      [PostType.BLOG, PostStatus.PUBLISHED, new Date(NOW.getTime() - DAY_MS)],
      [
        PostType.BLOG,
        PostStatus.SCHEDULED,
        new Date(NOW.getTime() + 7 * DAY_MS),
      ],
    ]);
  });

  it("örnek yükleme iki kez çalışınca üç kayıt kalır", async () => {
    await seedExamplePosts(prisma, NOW);
    await seedExamplePosts(prisma, NOW);

    expect(await prisma.post.count()).toBe(3);
  });
});

describe("posts tablosu (spec 0002)", () => {
  it("aynı tür ve slug reddedilir, farklı türde aynı slug kabul edilir", async () => {
    const post = { slug: "ayni-slug", title: "Başlık" };
    await prisma.post.create({ data: { ...post, type: PostType.BLOG } });

    await expect(
      prisma.post.create({ data: { ...post, type: PostType.BLOG } }),
    ).rejects.toMatchObject({ code: "P2002" });

    await expect(
      prisma.post.create({ data: { ...post, type: PostType.NEWS } }),
    ).resolves.toMatchObject({ type: PostType.NEWS });
  });

  it("kimlik veritabanında UUIDv7 olarak üretilir", async () => {
    const post = await prisma.post.create({
      data: { type: PostType.BLOG, slug: "kimlik", title: "Kimlik" },
    });

    expect(post.id).toMatch(UUID_V7);
  });

  it("zaman kolonları timestamptz", async () => {
    const columns = await prisma.$queryRaw<
      { column_name: string; data_type: string }[]
    >`SELECT column_name, data_type FROM information_schema.columns
      WHERE table_name = 'posts'
        AND column_name IN ('published_at', 'created_at', 'updated_at')
      ORDER BY column_name`;

    expect(columns).toEqual([
      { column_name: "created_at", data_type: "timestamp with time zone" },
      { column_name: "published_at", data_type: "timestamp with time zone" },
      { column_name: "updated_at", data_type: "timestamp with time zone" },
    ]);
  });
});
