import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDateTr } from "@/src/lib/format-date";
import { getVisibleBlogPost } from "@/src/modules/content/public";

// Önbellek yok: her istek o anki durumu okur (spec 0003, R-4; Known traps 2).
export const dynamic = "force-dynamic";

// Görünmeyen yazıda metadata da notFound() çağırır; <title> başlığı sızdırmaz (AC-2).
export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getVisibleBlogPost(slug);
  if (!post) notFound();
  return { title: post.title };
}

export default async function BlogPostPage({
  params,
}: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getVisibleBlogPost(slug);
  if (!post) notFound();

  return (
    <main>
      <article>
        <h1>{post.title}</h1>
        <p>
          <time dateTime={post.publishedAt.toISOString()}>
            {formatDateTr(post.publishedAt)}
          </time>
        </p>
      </article>
    </main>
  );
}
