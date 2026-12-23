// Girişin ikinci adımı (spec 0110).
import { generate } from "otplib";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeEach, describe, expect, inject, it, vi } from "vitest";
import { createPrismaClient, type PrismaClient } from "../db";
import {
  changePassword,
  createUser,
  resetTwoFactor,
  signIn,
  verifyCode,
} from "./accounts";
import * as sessions from "./sessions";
import { findSessionUser } from "./sessions";
import * as twoFactor from "./two-factor";
import { generateTwoFactorKey, readTwoFactorKey } from "./two-factor-key";

// Gerçek fonksiyonlar çalışır; yalnız çağrıları sayılır ya da araya girilir.
vi.mock("./two-factor", { spy: true });
vi.mock("./sessions", { spy: true });

const prisma: PrismaClient = createPrismaClient(inject("databaseUrl"));
const KEY = readTwoFactorKey(generateTwoFactorKey());
const OTHER_KEY = readTwoFactorKey(generateTwoFactorKey());
// 30 saniyelik bir dilimin tam başı.
const NOW = new Date("2026-06-15T09:00:00.000Z");
const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const at = (ms: number) => new Date(NOW.getTime() + ms);

const EMAIL = "yazar@example.com";
const OTHER = "obur@example.com";
const PASSWORD = "doğru şifre 1234";
const SECRET = twoFactor.createTotpSecret();
const OTHER_SECRET = twoFactor.createTotpSecret();
const WRONG_CODE = {
  ok: false,
  error: { code: "UNAUTHORIZED", message: "Kod hatalı veya süresi dolmuş." },
};
const LOCKED = {
  ok: false,
  error: {
    code: "RATE_LIMITED",
    message: "Çok fazla hatalı kod denendi. 15 dakika sonra yeniden dene.",
  },
};
const EXPIRED = {
  ok: false,
  error: {
    code: "FORBIDDEN",
    message: "Giriş süresi doldu. Baştan giriş yap.",
  },
};

let backupCodes: string[];
let otherBackupCodes: string[];

const totp = (now = NOW, secret = SECRET) =>
  generate({ secret, epoch: now.getTime() / 1000 });

// O an geçerli olmayan 6 haneli kod.
async function wrongCode(now = NOW) {
  const valid = await Promise.all(
    [-30, 0, 30].map((s) => totp(new Date(now.getTime() + s * SECOND_MS))),
  );
  return ["000000", "111111", "222222", "333333"].find(
    (code) => !valid.includes(code),
  )!;
}

async function firstStep({ email = EMAIL, now = NOW, remember = false } = {}) {
  const result = await signIn(
    prisma,
    { email, password: PASSWORD, remember },
    { ip: "203.0.113.7" },
    now,
  );
  if (!result.ok) throw new Error("ilk adım reddedildi");
  return result.value.token;
}

function check(
  token: string | undefined,
  code: string,
  { now = NOW, ip = "203.0.113.7", key = KEY } = {},
) {
  return verifyCode(
    prisma,
    key,
    { token, code },
    { ip, userAgent: "deneme tarayıcısı" },
    now,
  );
}

async function fail(times: number, token: string, now = NOW) {
  const code = await wrongCode(now);
  for (let i = 0; i < times; i++) {
    // Her deneme başka adresten; biri 6 haneli, biri yedek kod biçiminde.
    const attempt = i % 2 === 0 ? code : "ABCDE-FGHJK";
    expect(await check(token, attempt, { now, ip: `198.51.100.${i}` })).toEqual(
      WRONG_CODE,
    );
  }
}

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE users, sessions, login_attempts CASCADE`;
  const create = async (email: string, secret: string) => {
    const result = await createUser(
      prisma,
      KEY,
      { email, name: "Yazar", password: PASSWORD },
      { secret, lastStep: 0 },
    );
    if (!result.ok) throw new Error("hesap açılamadı");
    return result.value;
  };
  backupCodes = await create(EMAIL, SECRET);
  otherBackupCodes = await create(OTHER, OTHER_SECRET);
  vi.mocked(twoFactor.verifyTotp).mockClear();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("kod adımı (AC-1)", () => {
  it.each([
    [false, 12 * HOUR_MS],
    [true, 30 * 24 * HOUR_MS],
  ])(
    "doğru kod oturum açar; beni hatırla %s süreyi belirler (spec 0102, AC-4)",
    async (remember, duration) => {
      const result = await check(await firstStep({ remember }), await totp());
      if (!result.ok) throw new Error("kod reddedildi");
      const { token, expiresAt } = result.value;
      expect(expiresAt).toEqual(at(duration));
      const find = (now: Date) => findSessionUser(prisma, token, now);
      expect(await find(at(duration - 1))).toMatchObject({ email: EMAIL });
      expect(await find(at(duration))).toBeNull();
    },
  );

  it("10 dakika dolmadan hemen önce çalışır, dolunca çalışmaz", async () => {
    const token = await firstStep();
    const end = at(10 * MINUTE_MS);
    expect(await check(token, await totp(end), { now: end })).toEqual(EXPIRED);
    const last = at(10 * MINUTE_MS - 1);
    expect((await check(token, await totp(last), { now: last })).ok).toBe(true);
  });

  it("kullanılmış, bilinmeyen ve bozuk adım reddedilir", async () => {
    const token = await firstStep();
    expect((await check(token, await totp())).ok).toBe(true);
    for (const bad of [token, "A".repeat(43), "bozuk", undefined]) {
      expect(await check(bad, backupCodes[0])).toEqual(EXPIRED);
    }
    expect(await prisma.session.count()).toBe(1);
    expect(
      await prisma.backupCode.count({ where: { user: { email: EMAIL } } }),
    ).toBe(10);
  });
});

describe("tek kullanım (AC-2, AC-3)", () => {
  it("bir önceki ve bir sonraki dilimin kodu geçer, daha uzağı geçmez", async () => {
    for (const [seconds, valid] of [
      [-60, false],
      [-30, true],
      [0, true],
      [30, true],
      [60, false],
    ] as const) {
      const result = await check(
        await firstStep(),
        await totp(at(seconds * SECOND_MS)),
      );
      expect(result.ok, `${seconds}`).toBe(valid);
    }
  });

  it("kullanılmış kod başka adımda ve eşzamanlı istekte ikinci kez geçmez", async () => {
    const code = await totp();
    const tokens = [await firstStep(), await firstStep()];
    const results = await Promise.all(
      tokens.map((token) => check(token, code)),
    );
    expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    expect(results).toContainEqual(WRONG_CODE);
    expect(await check(await firstStep(), code)).toEqual(WRONG_CODE);
    expect(await prisma.session.count()).toBe(1);
  });

  it("aynı adıma eşzamanlı iki farklı geçerli kod tek oturum açar; öbür kod harcanmaz", async () => {
    const token = await firstStep();
    const results = await Promise.all([
      check(token, backupCodes[0]),
      check(token, backupCodes[1]),
    ]);
    expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    expect(results).toContainEqual(EXPIRED);
    expect(
      await prisma.backupCode.count({ where: { user: { email: EMAIL } } }),
    ).toBe(9);
  });

  it("10 yedek kodun her biri bir kez çalışır; yazım farkı fark etmez", async () => {
    const forms = [
      (code: string) => code,
      (code: string) => code.toLowerCase(),
      (code: string) => ` ${code.replace("-", " ")} `,
      (code: string) => code.replace("-", ""),
    ];
    for (const [i, code] of backupCodes.entries()) {
      const typed = forms[i % forms.length](code);
      expect((await check(await firstStep(), typed)).ok, typed).toBe(true);
      expect(await check(await firstStep(), code)).toEqual(WRONG_CODE);
    }
    expect(await prisma.session.count()).toBe(10);
  });

  it("yedek kod başka hesapta ve eşzamanlı ikinci istekte çalışmaz", async () => {
    expect(await check(await firstStep(), otherBackupCodes[0])).toEqual(
      WRONG_CODE,
    );
    const tokens = [await firstStep(), await firstStep()];
    const results = await Promise.all(
      tokens.map((token) => check(token, backupCodes[0])),
    );
    expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    expect(results).toContainEqual(WRONG_CODE);
  });
});

describe("kod kilidi (AC-4)", () => {
  it("farklı adreslerden 5 hatadan sonra doğru kodlar da reddedilir; yeni adım sıfırlamaz, öbür hesap girer", async () => {
    await fail(3, await firstStep());
    await fail(2, await firstStep());
    const token = await firstStep();
    expect(await check(token, await totp())).toEqual(LOCKED);
    expect(await check(token, backupCodes[0])).toEqual(LOCKED);
    const other = await check(
      await firstStep({ email: OTHER }),
      await totp(NOW, OTHER_SECRET),
    );
    expect(other.ok).toBe(true);
  });

  it("kilit son hatadan 15 dakika sonra açılır; kilitliyken denemek uzatmaz", async () => {
    await fail(5, await firstStep());
    const during = at(14 * MINUTE_MS);
    const token = await firstStep({ now: during });
    expect(await check(token, "000000", { now: during })).toEqual(LOCKED);
    const before = at(15 * MINUTE_MS - 1);
    expect(await check(token, await totp(before), { now: before })).toEqual(
      LOCKED,
    );
    const after = at(15 * MINUTE_MS);
    await fail(4, token, after);
    expect((await check(token, await totp(after), { now: after })).ok).toBe(
      true,
    );
  });

  it("başarılı giriş sayacı sıfırlar", async () => {
    await fail(4, await firstStep());
    expect((await check(await firstStep(), backupCodes[0])).ok).toBe(true);
    await fail(4, await firstStep());
    expect((await check(await firstStep(), backupCodes[1])).ok).toBe(true);
  });

  it("aynı anda gelen 10 yanlış koddan 5'i denetlenir", async () => {
    const token = await firstStep();
    const code = await wrongCode();
    const results = await Promise.all(
      Array.from({ length: 10 }, () => check(token, code)),
    );
    expect(
      results.filter((r) => !r.ok && r.error.code === "RATE_LIMITED"),
    ).toHaveLength(5);
    expect(twoFactor.verifyTotp).toHaveBeenCalledTimes(5);
  });
});

describe("ana anahtar ve saklama (AC-6, AC-7)", () => {
  it("yanlış ana anahtarla kod da yedek kod da hata verir, oturum açılmaz", async () => {
    const token = await firstStep();
    for (const code of [await totp(), backupCodes[0]]) {
      await expect(check(token, code, { key: OTHER_KEY })).rejects.toThrow(
        "TWO_FACTOR_KEY",
      );
    }
    expect(await prisma.session.count()).toBe(0);
    expect((await check(token, await totp())).ok).toBe(true);
  });

  it("öbür hesaptan kopyalanan telefon anahtarı çalışmaz", async () => {
    const other = await prisma.user.findUniqueOrThrow({
      where: { email: OTHER },
    });
    await prisma.user.update({
      where: { email: EMAIL },
      data: { totpSecret: other.totpSecret },
    });
    await expect(
      check(await firstStep(), await totp(NOW, OTHER_SECRET)),
    ).rejects.toThrow("TWO_FACTOR_KEY");
    expect(await prisma.session.count()).toBe(0);
  });
});

describe("tek işlemde yazma (AC-8, AC-9, doğrulama V-2)", () => {
  const fail = () => {
    throw new Error("yarıda kaldı");
  };

  it("kurulum yazılamazsa hesap da kalmaz", async () => {
    vi.mocked(twoFactor.createBackupCodes).mockImplementationOnce(fail);
    const email = "yeni@example.com";
    await expect(
      createUser(
        prisma,
        KEY,
        { email, name: "Yeni", password: PASSWORD },
        { secret: SECRET, lastStep: 0 },
      ),
    ).rejects.toThrow("yarıda kaldı");
    expect(await prisma.user.count({ where: { email } })).toBe(0);
  });

  it("kurtarma yarıda kalırsa eski kurulum ve yedek kodlar çalışır", async () => {
    vi.mocked(twoFactor.createBackupCodes).mockImplementationOnce(fail);
    await expect(
      resetTwoFactor(prisma, KEY, EMAIL, { secret: OTHER_SECRET, lastStep: 0 }),
    ).rejects.toThrow("yarıda kaldı");
    expect((await check(await firstStep(), await totp())).ok).toBe(true);
    expect((await check(await firstStep(), backupCodes[0])).ok).toBe(true);
  });
});

describe("denetim sürerken yenileme (AC-10)", () => {
  it.each([
    [
      "şifre",
      () => changePassword(prisma, { email: EMAIL, password: "yepyeni şifre" }),
    ],
    [
      "kurulum",
      () =>
        resetTwoFactor(prisma, KEY, EMAIL, {
          secret: OTHER_SECRET,
          lastStep: 0,
        }),
    ],
  ])("%s yenilenirse eski bilgilerle oturum açılmaz", async (_ad, renew) => {
    const token = await firstStep();
    const real = (await vi.importActual<typeof twoFactor>("./two-factor"))
      .verifyTotp;
    vi.mocked(twoFactor.verifyTotp).mockImplementationOnce(async (...args) => {
      const step = await real(...args);
      expect(step).not.toBeNull();
      await renew();
      return step;
    });
    expect(await check(token, await totp())).toEqual(EXPIRED);
    expect(await prisma.session.count()).toBe(0);
  });

  it("oturum açılırken başlayan yenileme o oturumu da kapatır", async () => {
    const token = await firstStep();
    const real = (await vi.importActual<typeof sessions>("./sessions"))
      .createSession;
    let renewal: Promise<unknown> | undefined;
    vi.mocked(sessions.createSession).mockImplementationOnce(
      async (...args) => {
        renewal = resetTwoFactor(prisma, KEY, EMAIL, {
          secret: OTHER_SECRET,
          lastStep: 0,
        });
        // Yenileme veritabanında bu işlemi beklemeye başlasın.
        await sleep(300);
        return real(...args);
      },
    );
    const result = await check(token, backupCodes[0]);
    await renewal;
    expect(result.ok).toBe(true);
    expect(await prisma.session.count()).toBe(0);
  });
});
