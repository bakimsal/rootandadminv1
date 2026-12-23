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
import {
  changePassword,
  createUser,
  resetTwoFactor,
  signIn,
  verifyCode,
} from "./accounts";
import * as passwords from "./password";
import { deleteSession, findPendingSignIn, findSessionUser } from "./sessions";
import { createTotpSecret } from "./two-factor";
import { generateTwoFactorKey, readTwoFactorKey } from "./two-factor-key";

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
const KEY = readTwoFactorKey(generateTwoFactorKey());
const SECRET = createTotpSecret();
const WRONG_KEY_VALUE = generateTwoFactorKey();
const WRONG_KEY = readTwoFactorKey(WRONG_KEY_VALUE);
const SETUP = { secret: SECRET, lastStep: 0 };
const REJECTED = {
  ok: false,
  error: { code: "UNAUTHORIZED", message: "E-posta veya şifre hatalı" },
};

let backupCodes: string[];

// Girişin ilk adımı.
function attempt({
  email = EMAIL,
  password = PASSWORD,
  ip = IP,
  now = NOW,
  remember = false,
} = {}) {
  return signIn(prisma, { email, password, remember }, { ip }, now);
}

// İki adım birden; ikinci adımda bir yedek kod harcar.
async function login(options: Parameters<typeof attempt>[0] = {}) {
  const pending = await attempt(options);
  if (!pending.ok) throw new Error("giriş reddedildi");
  const result = await verifyCode(
    prisma,
    KEY,
    { token: pending.value.token, code: backupCodes.pop()! },
    { ip: options.ip ?? IP, userAgent: "deneme tarayıcısı" },
    options.now ?? NOW,
  );
  if (!result.ok) throw new Error("kod reddedildi");
  return result.value.token;
}

async function fail(times: number, options: Parameters<typeof attempt>[0]) {
  for (let i = 0; i < times; i++) {
    expect(await attempt({ password: WRONG, ...options })).toEqual(REJECTED);
  }
}

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE users, sessions, login_attempts CASCADE`;
  const created = await createUser(
    prisma,
    KEY,
    { email: EMAIL, name: "Yazar", password: PASSWORD },
    SETUP,
  );
  if (!created.ok) throw new Error("hesap açılamadı");
  backupCodes = created.value;
  vi.mocked(passwords.verifyPassword).mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("giriş (spec 0102, AC-2)", () => {
  it("doğru bilgiler her seferinde yeni bir kod adımı açar, oturum açmaz (spec 0110, AC-1)", async () => {
    const first = await attempt();
    const second = await attempt({ email: "  YAZAR@Example.com " });
    if (!first.ok || !second.ok) throw new Error("giriş reddedildi");
    expect(first.value.token).not.toBe(second.value.token);
    for (const { token } of [first.value, second.value]) {
      expect(await findPendingSignIn(prisma, token, NOW)).toMatchObject({
        user: { email: EMAIL },
      });
      expect(await findSessionUser(prisma, token, NOW)).toBeNull();
    }
    expect(await prisma.session.count()).toBe(0);
  });

  it("kurulumu olmayan hesap doğru şifreyle de aynı yanıtı alır, aynı iş yapılır (spec 0110, AC-5)", async () => {
    await prisma.user.updateMany({ data: { totpSecret: null } });
    vi.mocked(passwords.verifyPassword).mockClear();
    expect(await attempt()).toEqual(REJECTED);
    expect(passwords.verifyPassword).toHaveBeenCalledTimes(1);
    expect(await prisma.pendingSignIn.count()).toBe(0);
  });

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
    expect(await prisma.pendingSignIn.count()).toBe(0);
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
    expect(await prisma.pendingSignIn.count()).toBe(0);
  });

  it("şifre ve kurulum yenileme açık kod adımlarını ve oturumları kapatır, öbür yazara dokunmaz (spec 0110, AC-9, AC-10)", async () => {
    const other = {
      email: "obur@example.com",
      name: "Öbür",
      password: PASSWORD,
    };
    await createUser(prisma, KEY, other, SETUP);
    const open = async () => {
      await login();
      await attempt();
      await attempt({ email: other.email });
      expect(await prisma.pendingSignIn.count()).toBeGreaterThan(1);
    };
    const left = () =>
      prisma.pendingSignIn.findMany({ select: { user: true } });

    await open();
    await changePassword(prisma, { email: EMAIL, password: PASSWORD });
    expect(await left()).toMatchObject([{ user: { email: other.email } }]);
    expect(await prisma.session.count()).toBe(0);

    await open();
    await resetTwoFactor(prisma, KEY, EMAIL, SETUP);
    for (const { user } of await left()) expect(user.email).toBe(other.email);
    expect(await prisma.session.count()).toBe(0);
  });
});

describe("deneme kilidi (spec 0102, AC-3)", () => {
  it("5 hatadan sonra doğru şifre de aynı yanıtla reddedilir; başka IP ve başka hesap girer", async () => {
    await createUser(
      prisma,
      KEY,
      { email: "obur@example.com", name: "Öbür", password: PASSWORD },
      SETUP,
    );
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
    const unused = backupCodes.slice(0, 5);
    const token = await login({ ip: "203.0.113.8" });
    const pending = await attempt({ ip: "203.0.113.8" });
    if (!pending.ok) throw new Error("giriş reddedildi");
    const [users, sessions, attempts, codes, pendings] = await Promise.all([
      prisma.user.findMany(),
      prisma.session.findMany(),
      prisma.loginAttempt.findMany(),
      prisma.backupCode.findMany(),
      prisma.pendingSignIn.findMany(),
    ]);
    expect([codes.length, pendings.length]).toEqual([9, 1]);
    const stored = inspect([users, sessions, attempts, codes, pendings], {
      depth: null,
      maxArrayLength: null,
    });
    expect(stored).toContain("$argon2id$");
    for (const secret of [
      PASSWORD,
      WRONG,
      token,
      pending.value.token,
      SECRET,
      ...unused,
      ...unused.map((code) => code.replace("-", "")),
    ]) {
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
    for (const method of [
      "log",
      "info",
      "warn",
      "error",
      "debug",
      "dir",
    ] as const) {
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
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
    const usedCode = backupCodes.at(-1)!;
    const token = await login();
    const pending = await attempt();
    if (!pending.ok) throw new Error("giriş reddedildi");
    const step = { token: pending.value.token, code: "123456" };
    await verifyCode(prisma, KEY, step, { ip: IP, userAgent: "x" }, NOW);
    await deleteSession(prisma, token);
    expect(await findSessionUser(prisma, token, NOW)).toBeNull();

    const offline = createPrismaClient("postgresql://a:b@127.0.0.1:1/yok");
    const info = { ip: IP, userAgent: "x" };
    const input = { email: EMAIL, password: PASSWORD, remember: true };
    for (const action of [
      () => signIn(offline, input, info, NOW),
      () => verifyCode(offline, KEY, step, info, NOW),
      () => verifyCode(prisma, WRONG_KEY, step, info, NOW),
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
    for (const secret of [
      ...SECRETS,
      token,
      step.token,
      step.code,
      usedCode,
      SECRET,
      WRONG_KEY_VALUE,
    ]) {
      expect(all).not.toContain(secret);
    }
  });

  it("başarılı giriş 90 günden eski oturum ve denemeleri, süresi geçmiş kod adımlarını siler, yenileri bırakır (spec 0110, AC-11)", async () => {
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
    const step = (tokenHash: string, expiresAt: Date) => ({
      userId: user.id,
      tokenHash,
      remember: false,
      createdAt: old,
      expiresAt,
    });
    await prisma.pendingSignIn.createMany({
      data: [step("geçmiş", NOW), step("geçerli", at(1))],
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
    await attempt();
    expect((await names())[0]).toEqual(["eski", "yeni"]);
    await login();
    const pendings = await prisma.pendingSignIn.findMany();
    expect(pendings.map((p) => p.tokenHash)).not.toContain("geçmiş");
    expect(pendings.map((p) => p.tokenHash)).toContain("geçerli");
    const [sessions, attempts] = await names();
    expect(sessions).toHaveLength(2);
    expect(sessions).toContain("yeni");
    expect(attempts).toEqual(["yeni"]);
    expect(
      await prisma.session.findFirst({ where: { tokenHash: { not: "yeni" } } }),
    ).toMatchObject({ ip: IP, userAgent: "deneme tarayıcısı" });
  });
});
