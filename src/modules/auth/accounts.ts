// Yazar hesapları ve iki adımlı giriş (spec 0102, R-1, R-2, R-7; spec 0110).
import type { Result } from "../../lib/result";
import { Prisma, type PrismaClient } from "../db";
import {
  attemptKey,
  clearAttempts,
  codeAttemptKey,
  reserveAttempt,
} from "./lockout";
import { emailSchema, hashPassword, verifyPassword } from "./password";
import {
  closeAllSessions,
  createPendingSignIn,
  createSession,
  deleteOldRecords,
  findPendingSignIn,
  type RequestInfo,
} from "./sessions";
import {
  createBackupCodes,
  decryptSecret,
  encryptSecret,
  hashBackupCode,
  verifyTotp,
} from "./two-factor";
import type { TwoFactorKey } from "./two-factor-key";

// Yanlış şifre, kayıtsız e-posta ve kilit aynı yanıtı alır; hesabın varlığı belli olmaz.
const REJECTED = {
  ok: false,
  error: { code: "UNAUTHORIZED", message: "E-posta veya şifre hatalı" },
} as const;

const WRONG_CODE = {
  ok: false,
  error: { code: "UNAUTHORIZED", message: "Kod hatalı veya süresi dolmuş." },
} as const;
const CODE_LOCKED = {
  ok: false,
  error: {
    code: "RATE_LIMITED",
    message: "Çok fazla hatalı kod denendi. 15 dakika sonra yeniden dene.",
  },
} as const;
const STEP_EXPIRED = {
  ok: false,
  error: {
    code: "FORBIDDEN",
    message: "Giriş süresi doldu. Baştan giriş yap.",
  },
} as const;

export type SignInInput = {
  email: string;
  password: string;
  remember: boolean;
};

// İlk adım: doğru şifre oturum değil, 10 dakikalık kod adımı açar (spec 0110, R-1).
export async function signIn(
  prisma: PrismaClient,
  { email, password, remember }: SignInInput,
  { ip }: Pick<RequestInfo, "ip">,
  now: Date,
): Promise<Result<{ token: string; expiresAt: Date }>> {
  const key = attemptKey(email, ip);
  if (!(await reserveAttempt(prisma, key, now))) return REJECTED;

  const parsed = emailSchema.safeParse(email);
  const user = parsed.success
    ? await prisma.user.findUnique({ where: { email: parsed.data } })
    : null;
  const valid = await verifyPassword(user?.passwordHash, password);
  if (!user || !valid) return REJECTED;

  // Kurulumu olmayan hesap da aynı yanıtı alır (spec 0110, R-2).
  if (!user.totpSecret) return REJECTED;

  return prisma.$transaction(async (tx) => {
    // Şifre tam bu sırada yenilendiyse eski şifreyle kod adımı açılmaz; yenileme bu satırın kilidini bekler.
    const unchanged = await tx.$queryRaw<unknown[]>`
      SELECT id FROM users
      WHERE id = ${user.id}::uuid AND password_hash = ${user.passwordHash}
      FOR SHARE`;
    if (unchanged.length === 0) return REJECTED;
    const pending = await createPendingSignIn(tx, user.id, remember, now);
    await clearAttempts(tx, key);
    return { ok: true, value: pending };
  });
}

class Rejection extends Error {
  constructor(readonly result: typeof WRONG_CODE | typeof STEP_EXPIRED) {
    super();
  }
}

// İkinci adım (spec 0110): kod doğruysa oturum açar. Ana anahtar yanlışsa fırlatır.
export async function verifyCode(
  prisma: PrismaClient,
  twoFactorKey: TwoFactorKey,
  { token, code }: { token: string | undefined; code: string },
  request: RequestInfo,
  now: Date,
): Promise<Result<{ token: string; expiresAt: Date }>> {
  const pending = await findPendingSignIn(prisma, token, now);
  if (!pending?.user.totpSecret) return STEP_EXPIRED;
  const { user } = pending;
  const { totpSecret } = pending.user;
  // Yedek kod yazılsa da açılır: yanlış ana anahtarla hiçbir yol çalışmaz (R-10).
  const secret = decryptSecret(totpSecret, user.id, twoFactorKey);

  const key = codeAttemptKey(user.id);
  if (!(await reserveAttempt(prisma, key, now))) return CODE_LOCKED;
  const step = await verifyTotp(secret, code, user.totpLastStep, now);

  try {
    return await prisma.$transaction(async (tx) => {
      // Aynı anda gelen kodlar ile şifre ve kurulum yenileme bu satırda sıraya girer.
      const unchanged = await tx.$queryRaw<unknown[]>`
        SELECT id FROM users
        WHERE id = ${user.id}::uuid AND totp_secret = ${totpSecret}
        FOR UPDATE`;
      if (unchanged.length === 0) throw new Rejection(STEP_EXPIRED);

      const used =
        step === null
          ? await tx.backupCode.deleteMany({
              where: {
                userId: user.id,
                codeHash: hashBackupCode(code, user.id, twoFactorKey),
              },
            })
          : await tx.user.updateMany({
              where: {
                id: user.id,
                OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }],
              },
              data: { totpLastStep: step },
            });
      if (used.count === 0) throw new Rejection(WRONG_CODE);
      // Adım bu sırada kullanıldıysa ya da şifre yenilenip kapandıysa kod da harcanmaz (geri alınır).
      const closed = await tx.pendingSignIn.deleteMany({
        where: { id: pending.id },
      });
      if (closed.count === 0) throw new Rejection(STEP_EXPIRED);

      const session = await createSession(
        tx,
        user.id,
        { ...request, remember: pending.remember },
        now,
      );
      await clearAttempts(tx, key);
      await deleteOldRecords(tx, now);
      return { ok: true, value: session };
    });
  } catch (error) {
    if (error instanceof Rejection) return error.result;
    throw error;
  }
}

export type TwoFactorSetup = { secret: string; lastStep: number };

// Kurulumu yazar ve yedek kodları döndürür; kodların kendisi saklanmaz (spec 0110, R-9).
async function writeTwoFactor(
  tx: Prisma.TransactionClient,
  twoFactorKey: TwoFactorKey,
  userId: string,
  { secret, lastStep }: TwoFactorSetup,
): Promise<string[]> {
  await tx.user.update({
    where: { id: userId },
    data: {
      totpSecret: encryptSecret(secret, userId, twoFactorKey),
      totpLastStep: lastStep,
    },
  });
  const codes = createBackupCodes();
  await tx.backupCode.deleteMany({ where: { userId } });
  await tx.backupCode.createMany({
    data: codes.map((code) => ({
      userId,
      codeHash: hashBackupCode(code, userId, twoFactorKey),
    })),
  });
  return codes;
}

// `email` ve `password` şemalarından geçmiş, kurulum kodu doğrulanmış olmalı. Yedek kodları döndürür.
export async function createUser(
  prisma: PrismaClient,
  twoFactorKey: TwoFactorKey,
  { email, name, password }: { email: string; name: string; password: string },
  setup: TwoFactorSetup,
): Promise<Result<string[]>> {
  const passwordHash = await hashPassword(password);
  try {
    const codes = await prisma.$transaction(async (tx) => {
      const { id } = await tx.user.create({
        data: { email, name, passwordHash },
      });
      return writeTwoFactor(tx, twoFactorKey, id, setup);
    });
    return { ok: true, value: codes };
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
}

const UNKNOWN_EMAIL = {
  ok: false,
  error: { code: "NOT_FOUND", message: "Bu e-postayla kayıtlı hesap yok." },
} as const;

// Kullanıcı satırını kilitler: sürmekte olan giriş ya önce biter ve kapatılır ya da reddedilir.
async function lockUser(
  tx: Prisma.TransactionClient,
  email: string,
): Promise<string | null> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM users WHERE email = ${email} FOR UPDATE`;
  return rows[0]?.id ?? null;
}

// Hesabın bütün oturumlarını ve açık kod adımlarını da kapatır (spec 0102, D-5).
export async function changePassword(
  prisma: PrismaClient,
  { email, password }: { email: string; password: string },
): Promise<Result<null>> {
  const passwordHash = await hashPassword(password);
  return prisma.$transaction(async (tx) => {
    const id = await lockUser(tx, email);
    if (!id) return UNKNOWN_EMAIL;
    await tx.user.update({ where: { id }, data: { passwordHash } });
    await closeAllSessions(tx, id);
    return { ok: true, value: null };
  });
}

// Telefonunu ve yedek kodlarını kaybeden yazar için (spec 0110, R-8). Yeni yedek kodları döndürür.
export async function resetTwoFactor(
  prisma: PrismaClient,
  twoFactorKey: TwoFactorKey,
  email: string,
  setup: TwoFactorSetup,
): Promise<Result<string[]>> {
  return prisma.$transaction(async (tx) => {
    const id = await lockUser(tx, email);
    if (!id) return UNKNOWN_EMAIL;
    const codes = await writeTwoFactor(tx, twoFactorKey, id, setup);
    await closeAllSessions(tx, id);
    return { ok: true, value: codes };
  });
}
