import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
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
// `raw` yanıtın sonuna Enter eklenmez (yapıştırma); parçalar ayrı ayrı gelir.
type Answer = string | { raw: string[] };
async function run(answers: Answer[], args: string[] = [], url = databaseUrl) {
  const input = Object.assign(new PassThrough(), {
    isTTY: true,
    setRawMode: () => {},
  });
  const output = new PassThrough();
  const left = [...answers];
  let text = "";
  let pasting = false;
  const reply = async (answer: Answer | undefined) => {
    await sleep(0);
    if (answer === undefined) return void input.end();
    if (typeof answer === "string") return void input.write(`${answer}\r`);
    pasting = true;
    for (const [i, part] of answer.raw.entries()) {
      if (i > 0) await sleep(20);
      if (i === answer.raw.length - 1) pasting = false;
      input.write(part);
    }
  };
  output.on("data", (chunk: Buffer) => {
    text += chunk.toString();
    // Parçalar gelirken görünen soruların yanıtı zaten yoldadır.
    if (/: $/.test(chunk.toString()) && !pasting) void reply(left.shift());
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
      "evet",
      PASSWORD,
      PASSWORD,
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

  const GOOD = [EMAIL, "Yazar", "evet", PASSWORD, PASSWORD];
  const replaced = (index: number, value: string) =>
    GOOD.map((answer, i) => (i === index ? value : answer));

  it.each([
    ["geçersiz e-posta", replaced(0, "yazar"), "E-posta geçersiz"],
    ["boş ad", replaced(1, "   "), "Ad 1–100 karakter"],
    ["kısa şifre", replaced(3, "11 karakter"), "Şifre 12–128"],
    ["uzun şifre", replaced(3, "x".repeat(129)), "Şifre 12–128"],
    ["uyuşmayan şifre", replaced(4, `${PASSWORD}x`), "İki şifre aynı değil"],
    ["onay yok", replaced(2, "e"), "Onaylanmadı"],
    ["yarıda kesme", GOOD.slice(0, 4), "Vazgeçildi"],
  ])("%s reddedilir ve hiçbir şey yazılmaz", async (_ad, answers, message) => {
    const { code, text } = await run(answers);
    expect(code).toBe(1);
    expect(text.trimEnd().split("\n").at(-1)).toContain(message);
    expect(await prisma.user.count()).toBe(0);
  });

  it("topluca yapıştırılan yanıtlarda şifre görünmez (review L-2)", async () => {
    const { code, text } = await run([GOOD.join("\r")]);
    expect(code).toBe(0);
    expect(text).toContain(EMAIL);
    expect(text).not.toContain(PASSWORD);
    expect(await login(EMAIL, PASSWORD)).not.toBeNull();
  });

  it.each([
    ["hesap açma", [EMAIL, "Yazar", "evet", PASSWORD], [], "\r"],
    ["hesap açma, CRLF", [EMAIL, "Yazar", "evet", PASSWORD], [], "\r\n"],
    ["şifre yenileme", [EMAIL, "evet", PASSWORD], ["sifre-yenile"], "\r"],
  ])(
    "sonunda Enter olmayan yapıştırmada şifre görünmez: %s (review R2-L-1)",
    async (_ad, lines, args, separator) => {
      if (args.length > 0) {
        await createUser(prisma, {
          email: EMAIL,
          name: "Yazar",
          password: NEW_PASSWORD,
        });
      }
      const { code, text } = await run(
        [{ raw: [lines.join(separator)] }, "", PASSWORD],
        args,
      );
      expect(code).toBe(0);
      expect(text).toContain(EMAIL);
      expect(text).not.toContain(PASSWORD);
      expect(await login(EMAIL, PASSWORD)).not.toBeNull();
    },
  );

  it.each([
    ["e-postanın", 5],
    ["adın", EMAIL.length + 6],
    ["onayın", EMAIL.length + 15],
  ])(
    "yapıştırma %s ortasından bölünse de yanıtlar karışmaz (review R3-L-1)",
    async (_ad, split) => {
      const pasted = `${EMAIL}\rAyşe Yılmaz\revet\r`;
      const { code } = await run([
        { raw: [pasted.slice(0, split), pasted.slice(split)] },
        PASSWORD,
        PASSWORD,
      ]);
      expect(code).toBe(0);
      expect(await prisma.user.findMany()).toMatchObject([
        { email: EMAIL, name: "Ayşe Yılmaz" },
      ]);
    },
  );

  it("silinen şifre Ctrl+Y ile görünür bir soruya geri gelmez (review L-2)", async () => {
    const [CTRL_U, CTRL_Y] = ["\x15", "\x19"];
    const { code, text } = await run([
      EMAIL,
      "Yazar",
      "evet",
      `${PASSWORD}${CTRL_U}${CTRL_Y}`,
      CTRL_Y,
      CTRL_Y,
    ]);
    expect(code).toBe(0);
    expect(text).not.toContain(PASSWORD);
    // Şifreden sonra yazılanı gösteren soru yoktur.
    expect(text.indexOf("Onaylamak")).toBeLessThan(text.indexOf("Şifre ("));
  });

  it("kayıtlı e-posta reddedilir, var olan hesap değişmez", async () => {
    await createUser(prisma, { email: EMAIL, name: "İlk", password: PASSWORD });
    const { code, text } = await run([
      EMAIL.toUpperCase(),
      "İkinci",
      "evet",
      NEW_PASSWORD,
      NEW_PASSWORD,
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
  const ANSWERS = [EMAIL, "evet", NEW_PASSWORD, NEW_PASSWORD];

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
    expect(text).toContain("15 dakika bekle"); // review L-3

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
