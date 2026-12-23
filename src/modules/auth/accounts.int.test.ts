import { inspect } from "node:util";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  inject,
  it,
  vi,
} from "vitest";
import { createPrismaClient, type PrismaClient } from "../db";
import { changePassword, createUser, signIn } from "./accounts";
import * as passwords from "./password";
import { deleteSession, findSessionUser } from "./sessions";

// Gerçek fonksiyonlar çalışır; yalnız kaç kez çağrıldıkları sayılır.
vi.mock("./password", { spy: true });

const prisma: PrismaClient = createPrismaClient(inject("databaseUrl"));
const NOW = new Date("2026-06-15T09:00:00.000Z");
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const at = (ms: number) => new Date(NOW.getTime() + ms);

const EMAIL = "yazar@example.com";
const PASSWORD = "doğru şifre 1234";
const WRONG = "yanlış şifre 1234";
const IP = "203.0.113.7";
const REJECTED = {
  ok: false,
  error: { code: "UNAUTHORIZED", message: "E-posta veya şifre hatalı" },
};

function attempt({
  email = EMAIL,
  password = PASSWORD,
  ip = IP,
  now = NOW,
  remember = false,
} = {}) {
  return signIn(
    prisma,
    { email, password, remember },
    { ip, userAgent: "deneme tarayıcısı" },
    now,
  );
}

async function fail(times: number, options: Parameters<typeof attempt>[0]) {
  for (let i = 0; i < times; i++) {
    expect(await attempt({ password: WRONG, ...options })).toEqual(REJECTED);
  }
}

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE users, sessions, login_attempts`;
  await createUser(prisma, { email: EMAIL, name: "Yazar", password: PASSWORD });
  vi.mocked(passwords.verifyPassword).mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("giriş (spec 0102, AC-2)", () => {
  it("doğru bilgiler her seferinde yeni bir oturum açar", async () => {
    const first = await attempt();
    const second = await attempt({ email: "  YAZAR@Example.com " });
    if (!first.ok || !second.ok) throw new Error("giriş reddedildi");
    expect(first.value.token).not.toBe(second.value.token);
    for (const { value } of [first, second]) {
      expect(await findSessionUser(prisma, value.token, NOW)).toMatchObject({
        email: EMAIL,
        name: "Yazar",
      });
    }
  });

  it.each([
    [false, 12 * 60 * MINUTE_MS],
    [true, 30 * DAY_MS],
  ])(
    "beni hatırla %s seçimi oturumun süresini belirler (AC-4, doğrulama V-1)",
    async (remember, duration) => {
      const result = await attempt({ remember });
      if (!result.ok) throw new Error("giriş reddedildi");
      const { token, expiresAt } = result.value;
      expect(expiresAt).toEqual(at(duration));
      const find = (now: Date) => findSessionUser(prisma, token, now);
      expect(await find(at(duration - 1))).not.toBeNull();
      expect(await find(at(duration))).toBeNull();
    },
  );

  it("yanlış şifre, kayıtsız ve geçersiz e-posta aynı yanıtı alır ve aynı işi yapar", async () => {
    for (const input of [
      { password: WRONG },
      { email: "yok@example.com" },
      { email: "e-posta değil" },
      { email: "a\0@example.com" },
      { password: "" },
      { password: "x".repeat(10_000) },
    ]) {
      vi.mocked(passwords.verifyPassword).mockClear();
      expect(await attempt(input)).toEqual(REJECTED);
      expect(passwords.verifyPassword).toHaveBeenCalledTimes(1);
    }
    expect(await prisma.session.count()).toBe(0);
  });

  it("giriş sürerken şifre yenilenirse eski şifreyle oturum açılmaz (AC-7)", async () => {
    const real = (await vi.importActual<typeof passwords>("./password"))
      .verifyPassword;
    vi.mocked(passwords.verifyPassword).mockImplementationOnce(
      async (hash, password) => {
        const valid = await real(hash, password);
        await changePassword(prisma, {
          email: EMAIL,
          password: "yepyeni şifre",
        });
        return valid;
      },
    );
    expect(await attempt()).toEqual(REJECTED);
    expect(await prisma.session.count()).toBe(0);
  });
});

describe("deneme kilidi (spec 0102, AC-3)", () => {
  it("5 hatadan sonra doğru şifre de aynı yanıtla reddedilir; başka IP ve başka hesap girer", async () => {
    await createUser(prisma, {
      email: "obur@example.com",
      name: "Öbür",
      password: PASSWORD,
    });
    await fail(4, {});
    await fail(1, { email: EMAIL.toUpperCase() });
    expect(await attempt()).toEqual(REJECTED);
    expect((await attempt({ ip: "203.0.113.8" })).ok).toBe(true);
    expect((await attempt({ email: "obur@example.com" })).ok).toBe(true);
  });

  it("4 hatadan sonra doğru şifre girer ve sayaç sıfırlanır", async () => {
    await fail(4, {});
    expect((await attempt()).ok).toBe(true);
    await fail(4, {});
    expect((await attempt()).ok).toBe(true);
  });

  it("kilit son hatadan 15 dakika sonra açılır; kilitliyken denemek uzatmaz", async () => {
    await fail(5, {});
    await fail(3, { now: at(14 * MINUTE_MS) });
    expect(await attempt({ now: at(15 * MINUTE_MS - 1) })).toEqual(REJECTED);
    // Kilit açılınca yeniden 5 hak vardır.
    await fail(4, { now: at(15 * MINUTE_MS) });
    expect((await attempt({ now: at(15 * MINUTE_MS) })).ok).toBe(true);
  });

  it("15 dakikaya yayılan hatalar kilitlemez", async () => {
    await fail(1, {});
    await fail(4, { now: at(15 * MINUTE_MS) });
    expect((await attempt({ now: at(15 * MINUTE_MS) })).ok).toBe(true);
  });

  it("aynı anda gelen 10 denemeden 5'inin şifresi denetlenir", async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => attempt({ password: WRONG })),
    );
    expect(results).toEqual(Array(10).fill(REJECTED));
    expect(passwords.verifyPassword).toHaveBeenCalledTimes(5);
  });

  it("kayıtsız e-posta da kilitlenir", async () => {
    await fail(6, { email: "yok@example.com" });
    expect(passwords.verifyPassword).toHaveBeenCalledTimes(5);
  });

  it("aynı /64 ağındaki IPv6 adresleri tek adres sayılır", async () => {
    for (let i = 1; i <= 5; i++) await fail(1, { ip: `2001:db8:1:2::${i}` });
    expect(await attempt({ ip: "2001:db8:1:2:9::9" })).toEqual(REJECTED);
    expect((await attempt({ ip: "2001:db8:1:3::1" })).ok).toBe(true);
  });
});

describe("saklama ve günlük (spec 0102, AC-5, AC-11)", () => {
  const SECRETS = [PASSWORD, WRONG, EMAIL, IP];

  it("tablolarda şifre ve jeton okunmaz; saklanan özet jeton yerine geçmez", async () => {
    await fail(1, {});
    const result = await attempt({ ip: "203.0.113.8" });
    if (!result.ok) throw new Error("giriş reddedildi");
    const [users, sessions, attempts] = await Promise.all([
      prisma.user.findMany(),
      prisma.session.findMany(),
      prisma.loginAttempt.findMany(),
    ]);
    const stored = inspect([users, sessions, attempts], { depth: null });
    expect(stored).toContain("$argon2id$");
    for (const secret of [PASSWORD, WRONG, result.value.token]) {
      expect(stored).not.toContain(secret);
    }
    expect(inspect(attempts)).not.toContain(EMAIL);
    expect(attempts).toHaveLength(1);
    expect(
      await findSessionUser(prisma, sessions[0].tokenHash, NOW),
    ).toBeNull();
  });

  it("günlüğe ve hata nesnesine şifre, jeton, e-posta ya da IP yazılmaz", async () => {
    const written: unknown[] = [];
    for (const method of ["log", "info", "warn", "error", "debug"] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        written.push(args);
      });
    }
    for (const stream of [process.stdout, process.stderr]) {
      vi.spyOn(stream, "write").mockImplementation((chunk) => {
        written.push(chunk.toString());
        return true;
      });
    }
    await fail(1, {});
    const result = await attempt();
    if (!result.ok) throw new Error("giriş reddedildi");
    const { token } = result.value;
    await deleteSession(prisma, token);
    expect(await findSessionUser(prisma, token, NOW)).toBeNull();

    const offline = createPrismaClient("postgresql://a:b@127.0.0.1:1/yok");
    const info = { ip: IP, userAgent: "x" };
    const input = { email: EMAIL, password: PASSWORD, remember: true };
    for (const action of [
      () => signIn(offline, input, info, NOW),
      () => findSessionUser(offline, token, NOW),
      () => deleteSession(offline, token),
      () => offline.user.findUnique({ where: { email: EMAIL } }),
    ]) {
      const error = await action().then(
        () => null,
        (reason: unknown) => reason,
      );
      expect(error).toBeInstanceOf(Error);
      written.push(inspect(error, { depth: null }));
    }
    const all = inspect(written, { depth: null, maxStringLength: null });
    vi.restoreAllMocks();
    for (const secret of [...SECRETS, token]) expect(all).not.toContain(secret);
  });

  it("başarılı giriş 90 günden eski oturum ve denemeleri siler, yenileri bırakır", async () => {
    const user = await prisma.user.findFirstOrThrow();
    const row = (name: string, createdAt: Date) => ({
      userId: user.id,
      tokenHash: name,
      ip: IP,
      userAgent: "x",
      createdAt,
      expiresAt: createdAt,
    });
    const old = at(-90 * DAY_MS - 1);
    const recent = at(-90 * DAY_MS);
    await prisma.session.createMany({
      data: [row("eski", old), row("yeni", recent)],
    });
    await prisma.loginAttempt.createMany({
      data: [
        { key: "eski", attemptedAt: old },
        { key: "yeni", attemptedAt: recent },
      ],
    });
    const names = async () => [
      (await prisma.session.findMany()).map((s) => s.tokenHash),
      (await prisma.loginAttempt.findMany()).map((a) => a.key),
    ];

    await fail(1, {});
    expect((await names())[0]).toEqual(["eski", "yeni"]);
    expect((await attempt()).ok).toBe(true);
    const [sessions, attempts] = await names();
    expect(sessions).toHaveLength(2);
    expect(sessions).toContain("yeni");
    expect(attempts).toEqual(["yeni"]);
    expect(
      await prisma.session.findFirst({ where: { tokenHash: { not: "yeni" } } }),
    ).toMatchObject({ ip: IP, userAgent: "deneme tarayıcısı" });
  });
});
