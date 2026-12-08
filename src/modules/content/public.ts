// Ziyaretçi sayfalarının content girişi (FD-1): yalnız görünür içerik döner.
// Yalnız uygulama içe aktarır; testler ve prisma/seed.ts `./visibility`'yi kullanır (B-24).
import "server-only";
import { cache } from "react";
import { getPrisma } from "../db";
import { findVisibleBlogPost, type VisibleBlogPost } from "./visibility";

export type { VisibleBlogPost };

// Sayfa ve metadata aynı istekte tek sorgu paylaşır; istekler arası önbellek yoktur (spec 0003, R-4).
export const getVisibleBlogPost = cache(
  (slug: string): Promise<VisibleBlogPost | null> =>
    findVisibleBlogPost(getPrisma(), slug, new Date()),
);
