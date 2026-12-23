import { afterAll, beforeEach, expect, inject, it } from "vitest";
import { createPrismaClient, type PrismaClient } from "../db";
import { createSession, deleteSession, findSessionUser } from "./sessions";

const prisma: PrismaClient = createPrismaClient(inject("databaseUrl"));
const NOW = new Date("2026-06-15T09:00:00.000Z");
const HOUR_MS = 60 * 60 * 1000;
const at = (ms: number) => new Date(NOW.getTime() + ms);

let userId: string;
const open = (remember = false) =>
  createSession(
    prisma,
    userId,
    { remember, ip: "203.0.113.7", userAgent: "x" },
    NOW,
  );

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE users, sessions, login_attempts CASCADE`;
  const user = await prisma.user.create({
    data: { email: "a@example.com", name: "A", passwordHash: "x" },
  });
  userId = user.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

it.each([
  [false, 12 * HOUR_MS],
  [true, 30 * 24 * HOUR_MS],
])(
  "beni hatırla %s: süre girişten sayılır ve kullanınca uzamaz (AC-4)",
  async (remember, duration) => {
    const { token, expiresAt } = await open(remember);
    expect(expiresAt).toEqual(at(duration));
    for (const ms of [0, duration / 2, duration - 1]) {
      expect(await findSessionUser(prisma, token, at(ms))).not.toBeNull();
    }
    expect(await findSessionUser(prisma, token, at(duration))).toBeNull();
  },
);

it("kapatılan oturum çalışmaz, aynı yazarın öbür oturumu çalışır (AC-8)", async () => {
  const phone = await open();
  const laptop = await open();
  await deleteSession(prisma, phone.token);
  expect(await findSessionUser(prisma, phone.token, NOW)).toBeNull();
  expect(await findSessionUser(prisma, laptop.token, NOW)).toMatchObject({
    id: userId,
  });
});

it("bozuk jeton veritabanına gitmeden reddedilir (AC-1)", async () => {
  const offline = createPrismaClient("postgresql://a:b@127.0.0.1:1/yok");
  for (const token of [
    undefined,
    "",
    "bozuk",
    "a".repeat(44),
    "ş".repeat(43),
  ]) {
    expect(await findSessionUser(offline, token, NOW)).toBeNull();
  }
});

it("tarayıcı bilgisi 500 karakterde kesilir", async () => {
  await createSession(
    prisma,
    userId,
    { remember: false, ip: "x", userAgent: "u".repeat(5000) },
    NOW,
  );
  const [session] = await prisma.session.findMany();
  expect(session.userAgent).toHaveLength(500);
});
