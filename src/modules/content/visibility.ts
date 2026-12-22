// Ziyaretçiye görünürlük kuralının tek yeri (BR-1, BR-2, INV-5; spec 0003 R-1, R-2).
import { PostStatus, PostType, type PrismaClient } from "../db";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_SLUG_LENGTH = 200;

// INV-3 biçimi: küçük harf a–z, rakam ve tek tireler; en fazla 200 karakter.
export function isValidSlug(slug: string): boolean {
  return slug.length <= MAX_SLUG_LENGTH && SLUG_PATTERN.test(slug);
}

export type VisibleBlogPost = {
  id: string;
  title: string;
  slug: string;
  publishedAt: Date;
};

type PostReader = Pick<PrismaClient, "post">;

// Görünür: durum Yayında ya da Zamanlanmış, yayın tarihi dolu ve `now`'dan ileride değil.
// Her ziyaretçi sorgusu bu koşulu `AND` içinde kullanır; kural kopyalanmaz (spec 0007, R-7).
export function gorunurKosulu(tur: PostType, now: Date) {
  return {
    type: tur,
    status: { in: [PostStatus.PUBLISHED, PostStatus.SCHEDULED] },
    publishedAt: { lte: now },
  };
}

// Geçersiz slug veritabanına hiç gitmez (AC-11).
export async function findVisibleBlogPost(
  db: PostReader,
  slug: string,
  now: Date,
): Promise<VisibleBlogPost | null> {
  if (!isValidSlug(slug)) return null;

  const post = await db.post.findFirst({
    where: { AND: [gorunurKosulu(PostType.BLOG, now), { slug }] },
    select: { id: true, title: true, slug: true, publishedAt: true },
  });

  if (!post?.publishedAt) return null;
  return { ...post, publishedAt: post.publishedAt };
}
