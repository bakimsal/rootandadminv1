// Oturumlar (docs/security.md, Identity and access; spec 0102, R-4, R-9).
import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "../db";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const REMEMBERED_MS = 30 * DAY_MS;
const DEFAULT_MS = 12 * HOUR_MS;
const RETENTION_MS = 90 * DAY_MS;
const MAX_USER_AGENT = 500;

// `__Host-`: alt alan adları (ileride medya) bu çerezi yazamaz.
export const SESSION_COOKIE = "__Host-oturum";
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export type RequestInfo = { ip: string; userAgent: string };

export async function createSession(
  db: Prisma.TransactionClient,
  userId: string,
  { remember, ip, userAgent }: RequestInfo & { remember: boolean },
  now: Date,
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(
    now.getTime() + (remember ? REMEMBERED_MS : DEFAULT_MS),
  );
  await db.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      ip,
      userAgent: userAgent.slice(0, MAX_USER_AGENT),
      createdAt: now,
      expiresAt,
    },
  });
  return { token, expiresAt };
}

// Süresi dolan ya da kapatılan oturumun kullanıcısı `null`'dır. Kullanmak süreyi uzatmaz (D-4).
export async function findSessionUser(
  db: Prisma.TransactionClient,
  token: string | undefined,
  now: Date,
): Promise<{ id: string; email: string; name: string } | null> {
  if (!token || !TOKEN.test(token)) return null;
  const session = await db.session.findFirst({
    where: { tokenHash: hashToken(token), expiresAt: { gt: now } },
    select: { user: { select: { id: true, email: true, name: true } } },
  });
  return session?.user ?? null;
}

export async function deleteSession(
  db: Prisma.TransactionClient,
  token: string,
): Promise<void> {
  await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

// 90 günden eski IP, tarayıcı ve deneme kayıtları (D-10): zamanlanmış iş yok, başarılı girişte çalışır.
export async function deleteOldRecords(
  db: Prisma.TransactionClient,
  now: Date,
): Promise<void> {
  const limit = new Date(now.getTime() - RETENTION_MS);
  await db.session.deleteMany({ where: { createdAt: { lt: limit } } });
  await db.loginAttempt.deleteMany({ where: { attemptedAt: { lt: limit } } });
}
