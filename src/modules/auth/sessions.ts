// Oturumlar ve kod adımları (docs/security.md, Identity and access; spec 0102, R-4, R-9; spec 0110, R-1, R-3).
import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "../db";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const REMEMBERED_MS = 30 * DAY_MS;
const DEFAULT_MS = 12 * HOUR_MS;
const RETENTION_MS = 90 * DAY_MS;
const PENDING_MS = 10 * 60 * 1000;
const MAX_USER_AGENT = 500;

// `__Host-`: alt alan adları (ileride medya) bu çerezi yazamaz.
export const SESSION_COOKIE = "__Host-oturum";
export const PENDING_COOKIE = "__Host-giris-adimi";
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

const createToken = () => randomBytes(32).toString("base64url");

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export type RequestInfo = { ip: string; userAgent: string };

export async function createSession(
  db: Prisma.TransactionClient,
  userId: string,
  { remember, ip, userAgent }: RequestInfo & { remember: boolean },
  now: Date,
): Promise<{ token: string; expiresAt: Date }> {
  const token = createToken();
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

// Kod adımı: şifre doğrulandı, kod bekleniyor. Oturum değildir, panel açmaz.
export async function createPendingSignIn(
  db: Prisma.TransactionClient,
  userId: string,
  remember: boolean,
  now: Date,
): Promise<{ token: string; expiresAt: Date }> {
  const token = createToken();
  const expiresAt = new Date(now.getTime() + PENDING_MS);
  await db.pendingSignIn.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      remember,
      createdAt: now,
      expiresAt,
    },
  });
  return { token, expiresAt };
}

export async function findPendingSignIn(
  db: Prisma.TransactionClient,
  token: string | undefined,
  now: Date,
) {
  if (!token || !TOKEN.test(token)) return null;
  return db.pendingSignIn.findFirst({
    where: { tokenHash: hashToken(token), expiresAt: { gt: now } },
    include: { user: true },
  });
}

// Hesabın bütün oturumlarını ve açık kod adımlarını kapatır (spec 0102, D-5; spec 0110, AC-9, AC-10).
export async function closeAllSessions(
  db: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  await db.session.deleteMany({ where: { userId } });
  await db.pendingSignIn.deleteMany({ where: { userId } });
}

// Süresi geçmiş kod adımları ile 90 günden eski IP, tarayıcı ve deneme kayıtları (spec 0102, D-10): zamanlanmış
// iş yok, başarılı girişte çalışır.
export async function deleteOldRecords(
  db: Prisma.TransactionClient,
  now: Date,
): Promise<void> {
  const limit = new Date(now.getTime() - RETENTION_MS);
  await db.session.deleteMany({ where: { createdAt: { lt: limit } } });
  await db.loginAttempt.deleteMany({ where: { attemptedAt: { lt: limit } } });
  await db.pendingSignIn.deleteMany({ where: { expiresAt: { lte: now } } });
}
