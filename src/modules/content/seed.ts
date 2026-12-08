import { PostStatus, PostType, type PrismaClient } from "../db";

const DAY_MS = 24 * 60 * 60 * 1000;

// Uydurma örnek içerik (spec 0002, A-3): gerçek kişi verisi yok.
// Tarihler yükleme anına göre hesaplanır (A-7); "şimdi" dışarıdan verilir.
export async function seedExamplePosts(
  prisma: PrismaClient,
  now: Date,
): Promise<void> {
  const posts = [
    {
      slug: "ornek-yayinda-yazi",
      title: "Örnek yayımlanmış yazı",
      status: PostStatus.PUBLISHED,
      publishedAt: new Date(now.getTime() - DAY_MS),
    },
    {
      slug: "ornek-taslak-yazi",
      title: "Örnek taslak yazı",
      status: PostStatus.DRAFT,
      publishedAt: null,
    },
    {
      slug: "ornek-zamanlanmis-yazi",
      title: "Örnek zamanlanmış yazı",
      status: PostStatus.SCHEDULED,
      publishedAt: new Date(now.getTime() + 7 * DAY_MS),
    },
  ];

  // (tür, slug) benzersiz olduğu için tekrar çalıştırmak kayıtları çoğaltmaz (AC-3).
  for (const post of posts) {
    const { slug, ...fields } = post;
    await prisma.post.upsert({
      where: { type_slug: { type: PostType.BLOG, slug } },
      update: fields,
      create: { type: PostType.BLOG, slug, ...fields },
    });
  }
}
