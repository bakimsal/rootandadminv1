import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import {
  createPrismaClient,
  PostStatus,
  PostType,
  type PrismaClient,
} from "../db";
import { findVisibleBlogPost } from "./visibility";

const NOW = new Date("2026-06-15T09:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const PAST = new Date(NOW.getTime() - DAY_MS);
const FUTURE = new Date(NOW.getTime() + 7 * DAY_MS);

const prisma: PrismaClient = createPrismaClient(inject("databaseUrl"));

function createPost(data: {
  slug: string;
  status: PostStatus;
  publishedAt: Date | null;
  type?: PostType;
}) {
  return prisma.post.create({
    data: { type: PostType.BLOG, title: `Başlık ${data.slug}`, ...data },
  });
}

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE posts`;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("ziyaretçiye görünürlük (spec 0003)", () => {
  it("yayında ve tarihi geçmiş yazı görünür", async () => {
    await createPost({
      slug: "yayinda",
      status: PostStatus.PUBLISHED,
      publishedAt: PAST,
    });

    await expect(
      findVisibleBlogPost(prisma, "yayinda", NOW),
    ).resolves.toMatchObject({
      slug: "yayinda",
      title: "Başlık yayinda",
      publishedAt: PAST,
    });
  });

  it("taslak görünmez", async () => {
    await createPost({
      slug: "taslak",
      status: PostStatus.DRAFT,
      publishedAt: null,
    });

    await expect(
      findVisibleBlogPost(prisma, "taslak", NOW),
    ).resolves.toBeNull();
  });

  it("gelecek tarihli zamanlanmış görünmez", async () => {
    await createPost({
      slug: "gelecek",
      status: PostStatus.SCHEDULED,
      publishedAt: FUTURE,
    });

    await expect(
      findVisibleBlogPost(prisma, "gelecek", NOW),
    ).resolves.toBeNull();
  });

  it("zamanlanmış yazı yayın tarihinden 1 ms önce görünmez, tam yayın tarihinde görünür", async () => {
    await createPost({
      slug: "zamanlanmis",
      status: PostStatus.SCHEDULED,
      publishedAt: NOW,
    });

    await expect(
      findVisibleBlogPost(prisma, "zamanlanmis", new Date(NOW.getTime() - 1)),
    ).resolves.toBeNull();
    await expect(
      findVisibleBlogPost(prisma, "zamanlanmis", NOW),
    ).resolves.toMatchObject({ slug: "zamanlanmis" });
  });

  it("yayında ama tarihi boş ya da gelecekte olan yazı görünmez", async () => {
    await createPost({
      slug: "tarihsiz",
      status: PostStatus.PUBLISHED,
      publishedAt: null,
    });
    await createPost({
      slug: "ileri-tarihli",
      status: PostStatus.PUBLISHED,
      publishedAt: FUTURE,
    });

    await expect(
      findVisibleBlogPost(prisma, "tarihsiz", NOW),
    ).resolves.toBeNull();
    await expect(
      findVisibleBlogPost(prisma, "ileri-tarihli", NOW),
    ).resolves.toBeNull();
  });

  it("yalnız haber olan slug /blog altında 404", async () => {
    await createPost({
      slug: "yalniz-haber",
      status: PostStatus.PUBLISHED,
      publishedAt: PAST,
      type: PostType.NEWS,
    });

    await expect(
      findVisibleBlogPost(prisma, "yalniz-haber", NOW),
    ).resolves.toBeNull();
  });

  it("taslağa çekilen ve silinen yazı hemen görünmez", async () => {
    const drafted = await createPost({
      slug: "geri-cekilen",
      status: PostStatus.PUBLISHED,
      publishedAt: PAST,
    });
    const deleted = await createPost({
      slug: "silinen",
      status: PostStatus.PUBLISHED,
      publishedAt: PAST,
    });

    await prisma.post.update({
      where: { id: drafted.id },
      data: { status: PostStatus.DRAFT },
    });
    await prisma.post.delete({ where: { id: deleted.id } });

    await expect(
      findVisibleBlogPost(prisma, "geri-cekilen", NOW),
    ).resolves.toBeNull();
    await expect(
      findVisibleBlogPost(prisma, "silinen", NOW),
    ).resolves.toBeNull();
  });
});
