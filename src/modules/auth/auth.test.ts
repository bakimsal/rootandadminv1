import { inspect } from "node:util";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cikisYap, girisYap, koduDogrula, requireSession } from "./index";
import { generateTwoFactorKey, readTwoFactorKey } from "./two-factor-key";

const jar = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
const accounts = vi.hoisted(() => ({ signIn: vi.fn(), verifyCode: vi.fn() }));
const db = vi.hoisted(() => ({
  session: { findFirst: vi.fn(), deleteMany: vi.fn() },
}));

vi.mock("next/headers", () => ({
  cookies: async () => jar,
  headers: async () =>
    new Headers({
      "x-vercel-forwarded-for": "203.0.113.7",
      "user-agent": "deneme",
    }),
}));
vi.mock("./accounts", () => accounts);
vi.mock("../db", () => ({ getPrisma: () => db }));

const TOKEN = "a".repeat(43);
const GIRISE = {
  digest: expect.stringContaining("/yonetim/giris"),
};

const KEY = generateTwoFactorKey();
const COOKIE = { httpOnly: true, secure: true, sameSite: "lax", path: "/" };
const PENDING_TOKEN = "b".repeat(43);

// Konsola ve standart çıktılara yazılan her şeyi toplar.
function captureLogs() {
  const written: unknown[] = [];
  const spies = [
    ...(["log", "info", "warn", "error", "debug", "dir"] as const).map(
      (method) =>
        vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
          written.push(args);
        }),
    ),
    ...[process.stdout, process.stderr].map((stream) =>
      vi.spyOn(stream, "write").mockImplementation((chunk) => {
        written.push(chunk.toString());
        return true;
      }),
    ),
  ];
  return {
    written,
    stop: () => {
      for (const spy of spies) spy.mockRestore();
    },
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("TWO_FACTOR_KEY", KEY);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("oturum yokken panel her zaman girişe yönlendirir (spec 0007, R-6)", async () => {
  await expect(requireSession()).rejects.toMatchObject(GIRISE);
  expect(db.session.findFirst).not.toHaveBeenCalled();
});

it("geçerli oturumun yazarını döndürür; bulunmayan oturum girişe gider (spec 0102, AC-1)", async () => {
  jar.get.mockReturnValue({ value: TOKEN });
  db.session.findFirst.mockResolvedValueOnce({
    user: { id: "1", email: "a@example.com", name: "Yazar" },
  });
  expect(await requireSession()).toEqual({
    kullaniciId: "1",
    eposta: "a@example.com",
    ad: "Yazar",
  });
  db.session.findFirst.mockResolvedValueOnce(null);
  await expect(requireSession()).rejects.toMatchObject(GIRISE);
});

it("ilk adım oturum değil kod adımı çerezi yazar (spec 0110, AC-1)", async () => {
  const input = { email: "a@example.com", password: "x", remember: true };
  const expiresAt = new Date("2026-07-15T09:10:00.000Z");
  accounts.signIn.mockResolvedValueOnce({
    ok: true,
    value: { token: PENDING_TOKEN, expiresAt },
  });
  expect(await girisYap(input)).toEqual({ ok: true, value: null });
  expect(accounts.signIn).toHaveBeenCalledWith(
    db,
    input,
    { ip: "203.0.113.7", userAgent: "deneme" },
    expect.any(Date),
  );
  expect(jar.set).toHaveBeenCalledExactlyOnceWith(
    "__Host-giris-adimi",
    PENDING_TOKEN,
    { ...COOKIE, expires: expiresAt },
  );
});

it("doğru kod oturum çerezini yazar, adım çerezini siler; çerezler betiklere kapalı, yalnız güvenli bağlantı ve kendi sitemiz için (spec 0102, AC-4; spec 0110, AC-1)", async () => {
  const expiresAt = new Date("2026-07-15T09:00:00.000Z");
  jar.get.mockReturnValue({ value: PENDING_TOKEN });
  accounts.verifyCode.mockResolvedValueOnce({
    ok: true,
    value: { token: TOKEN, expiresAt },
  });
  expect(await koduDogrula("123456")).toEqual({ ok: true, value: null });
  expect(jar.get).toHaveBeenCalledExactlyOnceWith("__Host-giris-adimi");
  expect(accounts.verifyCode).toHaveBeenCalledWith(
    db,
    readTwoFactorKey(KEY),
    { token: PENDING_TOKEN, code: "123456" },
    { ip: "203.0.113.7", userAgent: "deneme" },
    expect.any(Date),
  );
  expect(jar.set.mock.calls).toEqual([
    ["__Host-oturum", TOKEN, { ...COOKIE, expires: expiresAt }],
    ["__Host-giris-adimi", "", { ...COOKIE, maxAge: 0 }],
  ]);
});

it("ana anahtar yokken kod denetlenmeden hata verir (spec 0110, AC-6)", async () => {
  vi.stubEnv("TWO_FACTOR_KEY", undefined);
  const logs = captureLogs();
  try {
    await expect(koduDogrula("123456")).rejects.toThrow("TWO_FACTOR_KEY");
  } finally {
    logs.stop();
  }
  expect(logs.written).toEqual([]); // AC-7, doğrulama V-1
  expect(accounts.verifyCode).not.toHaveBeenCalled();
  expect(jar.set).not.toHaveBeenCalled();
});

it("reddedilen giriş ve kod çerez yazmaz", async () => {
  const rejected = { ok: false, error: { code: "UNAUTHORIZED", message: "x" } };
  accounts.signIn.mockResolvedValueOnce(rejected);
  expect(
    await girisYap({ email: "a", password: "b", remember: false }),
  ).toEqual(rejected);
  accounts.verifyCode.mockResolvedValueOnce(rejected);
  expect(await koduDogrula("123456")).toEqual(rejected);
  expect(jar.set).not.toHaveBeenCalled();
});

it("oturumsuz çıkış isteği hiçbir şey silmeden girişe gider (spec 0102, AC-8)", async () => {
  await expect(cikisYap()).rejects.toMatchObject(GIRISE);
  expect(db.session.deleteMany).not.toHaveBeenCalled();
});

it("çıkış oturumu ve çerezi siler; girişin iki adımı (reddedilince de) ve çıkış günlüğe hiçbir şey yazmaz (spec 0102, AC-5, AC-8, doğrulama V-2, V-4; spec 0110, AC-7)", async () => {
  const logs = captureLogs();
  try {
    accounts.signIn.mockResolvedValueOnce({
      ok: true,
      value: { token: TOKEN, expiresAt: new Date() },
    });
    const input = {
      email: "a@example.com",
      password: "gizli şifre 1234",
      remember: false,
    };
    const rejected = {
      ok: false,
      error: { code: "UNAUTHORIZED", message: "x" },
    };
    await girisYap(input);
    accounts.signIn.mockResolvedValueOnce(rejected);
    await girisYap(input);
    accounts.verifyCode.mockResolvedValueOnce({
      ok: true,
      value: { token: TOKEN, expiresAt: new Date() },
    });
    await koduDogrula("123456");
    accounts.verifyCode.mockResolvedValueOnce(rejected);
    await koduDogrula("123456");
    jar.get.mockReturnValue({ value: TOKEN });
    db.session.findFirst.mockResolvedValue({
      user: { id: "1", email: "a@example.com", name: "Yazar" },
    });
    await cikisYap();
  } finally {
    logs.stop();
  }
  expect(inspect(logs.written, { depth: null })).toBe("[]");
  expect(db.session.deleteMany).toHaveBeenCalledTimes(1);
  expect(jar.set).toHaveBeenLastCalledWith("__Host-oturum", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
});
