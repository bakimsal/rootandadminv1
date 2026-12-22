// Yazar hesapları ve giriş (spec 0102, R-1, R-2, R-7).
import type { Result } from "../../lib/result";
import { Prisma, type PrismaClient } from "../db";
import { attemptKey, clearAttempts, reserveAttempt } from "./lockout";
import { emailSchema, hashPassword, verifyPassword } from "./password";
import { createSession, deleteOldRecords, type RequestInfo } from "./sessions";

// Yanlış şifre, kayıtsız e-posta ve kilit aynı yanıtı alır; hesabın varlığı belli olmaz.
const REJECTED = {
  ok: false,
  error: { code: "UNAUTHORIZED", message: "E-posta veya şifre hatalı" },
} as const;

export type SignInInput = {
  email: string;
  password: string;
  remember: boolean;
};

export async function signIn(
  prisma: PrismaClient,
  { email, password, remember }: SignInInput,
  request: RequestInfo,
  now: Date,
): Promise<Result<{ token: string; expiresAt: Date }>> {
  const key = attemptKey(email, request.ip);
  if (!(await reserveAttempt(prisma, key, now))) return REJECTED;

  const parsed = emailSchema.safeParse(email);
  const user = parsed.success
    ? await prisma.user.findUnique({ where: { email: parsed.data } })
    : null;
  const valid = await verifyPassword(user?.passwordHash, password);
  if (!user || !valid) return REJECTED;

  return prisma.$transaction(async (tx) => {
    // Şifre tam bu sırada yenilendiyse eski şifreyle oturum açılmaz; yenileme bu satırın kilidini bekler.
    const unchanged = await tx.$queryRaw<unknown[]>`
      SELECT id FROM users
      WHERE id = ${user.id}::uuid AND password_hash = ${user.passwordHash}
      FOR SHARE`;
    if (unchanged.length === 0) return REJECTED;
    const session = await createSession(
      tx,
      user.id,
      { ...request, remember },
      now,
    );
    await clearAttempts(tx, key);
    await deleteOldRecords(tx, now);
    return { ok: true, value: session };
  });
}

// `email` ve `password` şemalarından geçmiş olmalı (password.ts).
export async function createUser(
  prisma: PrismaClient,
  { email, name, password }: { email: string; name: string; password: string },
): Promise<Result<null>> {
  const passwordHash = await hashPassword(password);
  try {
    await prisma.user.create({ data: { email, name, passwordHash } });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        ok: false,
        error: { code: "CONFLICT", message: "Bu e-postayla bir hesap var." },
      };
    }
    throw error;
  }
  return { ok: true, value: null };
}

// Hesabın bütün oturumlarını da kapatır (D-5).
export async function changePassword(
  prisma: PrismaClient,
  { email, password }: { email: string; password: string },
): Promise<Result<null>> {
  const passwordHash = await hashPassword(password);
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.user.updateMany({
      where: { email },
      data: { passwordHash },
    });
    if (count === 0) {
      return {
        ok: false,
        error: {
          code: "NOT_FOUND",
          message: "Bu e-postayla kayıtlı hesap yok.",
        },
      };
    }
    await tx.session.deleteMany({ where: { user: { email } } });
    return { ok: true, value: null };
  });
}
