import { beforeEach, expect, it, vi } from "vitest";
import { cikisYap, girisYap, requireSession } from "./index";

const jar = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
const accounts = vi.hoisted(() => ({ signIn: vi.fn() }));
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

beforeEach(() => {
  vi.resetAllMocks();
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

it("giriş çerezi betiklere kapalı, yalnız güvenli bağlantı ve kendi sitemiz için (spec 0102, AC-4)", async () => {
  const input = { email: "a@example.com", password: "x", remember: true };
  const expiresAt = new Date("2026-07-15T09:00:00.000Z");
  accounts.signIn.mockResolvedValueOnce({
    ok: true,
    value: { token: TOKEN, expiresAt },
  });
  expect(await girisYap(input)).toEqual({ ok: true, value: null });
  expect(accounts.signIn).toHaveBeenCalledWith(
    db,
    input,
    { ip: "203.0.113.7", userAgent: "deneme" },
    expect.any(Date),
  );
  expect(jar.set).toHaveBeenCalledExactlyOnceWith("__Host-oturum", TOKEN, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
});

it("reddedilen giriş çerez yazmaz", async () => {
  const rejected = { ok: false, error: { code: "UNAUTHORIZED", message: "x" } };
  accounts.signIn.mockResolvedValueOnce(rejected);
  expect(
    await girisYap({ email: "a", password: "b", remember: false }),
  ).toEqual(rejected);
  expect(jar.set).not.toHaveBeenCalled();
});

it("oturumsuz çıkış isteği hiçbir şey silmeden girişe gider (spec 0102, AC-8)", async () => {
  await expect(cikisYap()).rejects.toMatchObject(GIRISE);
  expect(db.session.deleteMany).not.toHaveBeenCalled();
});
