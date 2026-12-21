// Ziyaretçi sorguları (Şerit B, docs/ekip-plani.md K-9). Her sorgu `gorunurKosulu`'nu `AND` içinde kullanır;
// böylece sonradan eklenen bir alan görünürlük kuralını ezemez (SA-2, INV-5).
// `server-only` içermez, testlerden çağrılabilir; sayfalara `./public` üzerinden açılır (FD-1, B-24).
import type { PostType, PrismaClient } from "../db";
import { gorunurKosulu } from "./visibility";

type PostCounter = Pick<PrismaClient, "post">;

export function gorunurIcerikSayisi(
  db: PostCounter,
  tur: PostType,
  now: Date,
): Promise<number> {
  return db.post.count({ where: { AND: [gorunurKosulu(tur, now)] } });
}
