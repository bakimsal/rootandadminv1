// Ziyaretçi sayfalarının taxonomy girişi (FD-1, docs/ekip-plani.md K-8). T-0 taslağı: kategori yok; içi B-40'ta dolar.
import "server-only";
import type { Kategori } from "./index";

export type { Kategori };

export const yayindakiKategoriler: () => Promise<Kategori[]> = async () => [];

export const kategoriGetir: (
  slug: string,
) => Promise<Kategori | null> = async () => null;
