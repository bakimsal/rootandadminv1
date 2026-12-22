import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { PassThrough } from "node:stream";
import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createPrismaClient, type PrismaClient } from "../db";
import { createUser, signIn } from "./accounts";
import { runAccountCommand } from "./hesap-komutu";
import { findSessionUser } from "./sessions";

const databaseUrl = inject("databaseUrl");
const prisma: PrismaClient = createPrismaClient(databaseUrl);
const EMAIL = "yazar@example.com";
const PASSWORD = "doğru şifre 1234";
const NEW_PASSWORD = "yepyeni şifre 99";

// Her soru göründükçe sıradaki yanıtı "yazar"; terminal gibi davranır (yazılanı readline yankılar).
async function run(answers: string[], args: string[] = [], url = databaseUrl) {
  const input = Object.assign(new PassThrough(), {
    isTTY: true,
    setRawMode: () => {},
  });
  const output = new PassThrough();
  const left = [...answers];
  let text = "";
  output.on("data", (chunk: Buffer) => {
    text += chunk.toString();
    if (/: $/.test(chunk.toString())) {
      const answer = left.shift();
      setImmediate(() =>
        answer === undefined ? input.end() : input.write(`${answer}\r`),
      );
    }
  });
  const code = await runAccountCommand(args, prisma, url, { input, output });
  return { code, text, unused: left.length };
}

async function login(email: string, password: string) {
  const now = new Date();
  const result = await signIn(
    prisma,
    { email, password, remember: false },
    { ip: "203.0.113.7", userAgent: "x" },
    now,
  );
  return result.ok ? result.value.token : null;
}

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE users, sessions, login_attempts`;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("hesap açma komutu (spec 0102, AC-6)", () => {
  it("hesabı açar; şifre ekranda görünmez, yazılacak yer görünür", async () => {
    const { code, text } = await run([
      " Yazar@Example.com",
      "Abdulbaki İmsal",
      PASSWORD,
      PASSWORD,
      "evet",
    ]);
    expect(code).toBe(0);
    expect(text).toContain("yerel veritabanı");
    expect(text).toContain("Hesap açıldı.");
    // Yankı çalışıyor: gizli olmayan yanıt görünür.
    expect(text).toContain("Abdulbaki İmsal");
    expect(text).not.toContain(PASSWORD);
    for (const part of PASSWORD.split(" ")) expect(text).not.toContain(part);
    expect(await login(EMAIL, PASSWORD)).not.toBeNull();
  });

  const GOOD = [EMAIL, "Yazar", PASSWORD, PASSWORD, "evet"];
  const replaced = (index: number, value: string) =>
    GOOD.map((answer, i) => (i === index ? value : answer));

  it.each([
    ["geçersiz e-posta", replaced(0, "yazar"), "E-posta geçersiz"],
    ["boş ad", replaced(1, "   "), "Ad 1–100 karakter"],
    ["kısa şifre", replaced(2, "11 karakter"), "Şifre 12–128"],
    ["uzun şifre", replaced(2, "x".repeat(129)), "Şifre 12–128"],
    ["uyuşmayan şifre", replaced(3, `${PASSWORD}x`), "İki şifre aynı değil"],
    ["onay yok", replaced(4, "e"), "Onaylanmadı"],
    ["yarıda kesme", GOOD.slice(0, 3), "Vazgeçildi"],
  ])("%s reddedilir ve hiçbir şey yazılmaz", async (_ad, answers, message) => {
    const { code, text } = await run(answers);
    expect(code).toBe(1);
    expect(text.trimEnd().split("\n").at(-1)).toContain(message);
    expect(await prisma.user.count()).toBe(0);
  });

  it("kayıtlı e-posta reddedilir, var olan hesap değişmez", async () => {
    await createUser(prisma, { email: EMAIL, name: "İlk", password: PASSWORD });
    const { code, text } = await run([
      EMAIL.toUpperCase(),
      "İkinci",
      NEW_PASSWORD,
      NEW_PASSWORD,
      "evet",
    ]);
    expect(code).toBe(1);
    expect(text).toContain("Bu e-postayla bir hesap var.");
    expect(await prisma.user.findMany()).toMatchObject([{ name: "İlk" }]);
    expect(await login(EMAIL, PASSWORD)).not.toBeNull();
  });

  it("parametreyle verilen bilgi reddedilir ve ekrana yazılmaz", async () => {
    const { code, text } = await run(GOOD, [EMAIL, PASSWORD]);
    expect(code).toBe(1);
    expect(text).toContain("parametreyle verilmez");
    expect(text).not.toContain(PASSWORD);
    expect(await prisma.user.count()).toBe(0);
  });

  it("uzak veritabanı ayırt edilir; adres ve şifresi gösterilmez", async () => {
    const { text } = await run(
      [],
      [],
      "postgresql://biri:gizli@sunucu.example.com/canli",
    );
    expect(text).toContain('uzak veritabanı, adı "canli"');
    expect(text).not.toMatch(/gizli|sunucu/);
  });

  it("gerçek süreç olarak çalışır ve hesabı açar", async () => {
    const child = spawn(
      process.execPath,
      [
        createRequire(import.meta.url).resolve("tsx/cli"),
        "scripts/hesap-olustur.ts",
      ],
      { env: { ...process.env, DATABASE_URL: databaseUrl } },
    );
    let text = "";
    child.stdout.on("data", (chunk: Buffer) => (text += chunk.toString()));
    child.stderr.on("data", (chunk: Buffer) => (text += chunk.toString()));
    child.stdin.end(`${GOOD.join("\n")}\n`);
    const code = await new Promise((resolve) => child.on("close", resolve));
    expect(text).toContain("Hesap açıldı.");
    expect(code).toBe(0);
    expect(text).not.toContain(PASSWORD);
    expect(await login(EMAIL, PASSWORD)).not.toBeNull();
  });
});

describe("şifre yenileme komutu (spec 0102, AC-7)", () => {
  const ANSWERS = [EMAIL, NEW_PASSWORD, NEW_PASSWORD, "evet"];

  it("eski şifreyi ve o hesabın oturumlarını kapatır, öbür yazara dokunmaz", async () => {
    const other = "obur@example.com";
    for (const email of [EMAIL, other]) {
      await createUser(prisma, { email, name: "Yazar", password: PASSWORD });
    }
    const mine = [await login(EMAIL, PASSWORD), await login(EMAIL, PASSWORD)];
    const theirs = await login(other, PASSWORD);

    const { code, text } = await run(ANSWERS, ["sifre-yenile"]);
    expect(code).toBe(0);
    expect(text).not.toContain(NEW_PASSWORD);

    const find = (token: string | null) =>
      findSessionUser(prisma, token!, new Date());
    for (const token of mine) expect(await find(token)).toBeNull();
    expect(await find(theirs)).toMatchObject({ email: other });
    expect(await login(EMAIL, PASSWORD)).toBeNull();
    expect(await login(EMAIL, NEW_PASSWORD)).not.toBeNull();
  });

  it("kayıtsız e-posta reddedilir", async () => {
    const { code, text } = await run(ANSWERS, ["sifre-yenile"]);
    expect(code).toBe(1);
    expect(text).toContain("Bu e-postayla kayıtlı hesap yok.");
  });
});
