// Kaba kuvvet kilidi (docs/security.md; spec 0102, R-3, D-9; spec 0110, R-6).
import { createHash } from "node:crypto";
import type { PrismaClient, Prisma } from "../db";
import { lockoutAddress } from "./client-ip";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

// Yazılan e-posta okunur hâlde saklanmaz: bu kutuya yanlışlıkla şifre de yazılabilir.
export function attemptKey(email: string, ip: string): string {
  return createHash("sha256")
    .update(JSON.stringify([email.trim().toLowerCase(), lockoutAddress(ip)]))
    .digest("hex");
}

// Kod adımının kilidi hesabın tamamınadır: buraya yalnız şifreyi bilen gelir, adres değiştirmesi işe yaramasın.
export function codeAttemptKey(userId: string): string {
  return createHash("sha256")
    .update(JSON.stringify(["kod", userId]))
    .digest("hex");
}

// Denemeyi şifre ya da kod denetlenmeden önce sayar; böylece aynı anda gelen istekler sınırı aşamaz.
// Kilitliyse `false` döner ve kayıt yazmaz (kilit uzamaz).
export function reserveAttempt(
  prisma: PrismaClient,
  key: string,
  now: Date,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
    const last = await tx.loginAttempt.findMany({
      where: { key },
      orderBy: { attemptedAt: "desc" },
      take: MAX_ATTEMPTS,
      select: { attemptedAt: true },
    });
    if (last.length === MAX_ATTEMPTS) {
      const newest = last[0].attemptedAt.getTime();
      const oldest = last[MAX_ATTEMPTS - 1].attemptedAt.getTime();
      const locked =
        newest - oldest < WINDOW_MS && now.getTime() < newest + WINDOW_MS;
      if (locked) return false;
    }
    await tx.loginAttempt.create({ data: { key, attemptedAt: now } });
    return true;
  });
}

export async function clearAttempts(
  db: Prisma.TransactionClient,
  key: string,
): Promise<void> {
  await db.loginAttempt.deleteMany({ where: { key } });
}
