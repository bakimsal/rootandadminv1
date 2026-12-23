import { execFile, spawn } from "node:child_process";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { setTimeout as sleep } from "node:timers/promises";
import { createRequire } from "node:module";
import { PassThrough } from "node:stream";
import { generate } from "otplib";
import { afterAll, beforeEach, describe, expect, inject, it, vi } from "vitest";
import { createPrismaClient, type PrismaClient } from "../db";
import { createUser, signIn, verifyCode } from "./accounts";
import { runAccountCommand } from "./hesap-komutu";
import { findPendingSignIn, findSessionUser } from "./sessions";
import { createTotpSecret } from "./two-factor";
import { generateTwoFactorKey, readTwoFactorKey } from "./two-factor-key";

const databaseUrl = inject("databaseUrl");
const prisma: PrismaClient = createPrismaClient(databaseUrl);
const EMAIL = "yazar@example.com";
const PASSWORD = "gizlikelime kırmızı çınar";
const NEW_PASSWORD = "yepyeni şifre 99";
const KEY_VALUE = generateTwoFactorKey();
const KEY = readTwoFactorKey(KEY_VALUE);
const BACKUP_CODE = /[2-9A-Z]{5}-[2-9A-Z]{5}/g;

const shownSecret = (text: string) =>
  /Anahtar: +([A-Z2-7 ]+)/.exec(text)![1].replaceAll(" ", "");
const totp = (secret: string, now = new Date()) =>
  generate({ secret, epoch: Math.floor(now.getTime() / 1000) });
// Telefon: ekranda görünen anahtarı ekler ve o anki kodu söyler.
const PHONE = (text: string) => totp(shownSecret(text));

// Her soru göründükçe sıradaki yanıtı "yazar"; terminal gibi davranır (yazılanı readline yankılar).
// `raw` yanıtın sonuna Enter eklenmez (yapıştırma); parçalar ayrı ayrı gelir.
type Answer =
  string | { raw: string[] } | ((text: string) => string | Promise<string>);
async function run(
  answers: Answer[],
  args: string[] = [],
  options: { url?: string; twoFactorKey?: string | undefined } = {},
) {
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
    if (typeof answer === "function") answer = await answer(text);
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
  const code = await runAccountCommand(
    args,
    {
      prisma,
      databaseUrl: options.url ?? databaseUrl,
      twoFactorKey:
        "twoFactorKey" in options ? options.twoFactorKey : KEY_VALUE,
    },
    { input, output },
  );
  return { code, text, unused: left.length };
}

// Yalnız ilk adım: şifre geçerli mi?
async function login(email: string, password: string, now = new Date()) {
  const result = await signIn(
    prisma,
    { email, password, remember: false },
    { ip: "203.0.113.7" },
    now,
  );
  return result.ok ? result.value.token : null;
}

// İki adım birden; oturumun jetonu ya da reddedildiyse `null`.
async function fullLogin(email: string, code: string, now = new Date()) {
  const token = await login(email, PASSWORD, now);
  const result = await verifyCode(
    prisma,
    KEY,
    { token: token!, code },
    { ip: "203.0.113.7", userAgent: "x" },
    now,
  );
  return result.ok ? result.value.token : null;
}

async function account(email: string, name = "Yazar", password = PASSWORD) {
  const secret = createTotpSecret();
  const result = await createUser(
    prisma,
    KEY,
    { email, name, password },
    { secret, lastStep: 0 },
  );
  if (!result.ok) throw new Error("hesap açılamadı");
  return { secret, backupCodes: result.value };
}

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE users, sessions, login_attempts CASCADE`;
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
      PHONE,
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

    // Kurulumda kullanılan kod girişte geçmez; sıradaki kod ve her yedek kod geçer (spec 0110, AC-8).
    const secret = shownSecret(text);
    const next = new Date(Date.now() + 30_000);
    const row = await prisma.user.findFirstOrThrow();
    const usedAt = new Date(row.totpLastStep! * 30_000);
    expect(
      await fullLogin(EMAIL, await totp(secret, usedAt), usedAt),
    ).toBeNull();
    expect(
      await fullLogin(EMAIL, await totp(secret, next), next),
    ).not.toBeNull();
    const codes = text.match(BACKUP_CODE)!;
    expect(new Set(codes).size).toBe(10);
    for (const backup of codes) {
      expect(await fullLogin(EMAIL, backup)).not.toBeNull();
    }
  });

  const GOOD: Answer[] = [EMAIL, "Yazar", "evet", PHONE, PASSWORD, PASSWORD];
  const replaced = (index: number, value: Answer) =>
    GOOD.map((answer, i) => (i === index ? value : answer));

  it.each([
    ["geçersiz e-posta", replaced(0, "yazar"), "E-posta geçersiz"],
    ["boş ad", replaced(1, "   "), "Ad 1–100 karakter"],
    ["kısa şifre", replaced(4, "11 karakter"), "Şifre 12–128"],
    ["uzun şifre", replaced(4, "x".repeat(129)), "Şifre 12–128"],
    ["uyuşmayan şifre", replaced(5, `${PASSWORD}x`), "İki şifre aynı değil"],
    ["onay yok", replaced(2, "e"), "Onaylanmadı"],
    ["yarıda kesme", GOOD.slice(0, 5), "Vazgeçildi"],
    ["kod sorulurken kesme", GOOD.slice(0, 3), "Vazgeçildi"],
    [
      "üç yanlış kod",
      [...GOOD.slice(0, 3), "000000", "", "abc"],
      "Kod üç kez tutmadı",
    ],
  ])("%s reddedilir ve hiçbir şey yazılmaz", async (_ad, answers, message) => {
    const { code, text } = await run(answers);
    expect(code).toBe(1);
    expect(text.trimEnd().split("\n").at(-1)).toContain(message);
    expect(text).not.toMatch(BACKUP_CODE);
    expect(await prisma.user.count()).toBe(0);
  });

  it("iki yanlış koddan sonra doğru kod kabul edilir (spec 0110, R-7)", async () => {
    const answers = [...GOOD];
    answers.splice(3, 0, "000000", "111111");
    const { code, text } = await run(answers);
    expect(code).toBe(0);
    expect(text.match(/Kod tutmadı/g)).toHaveLength(2);
  });

  it.each([undefined, "", "bozuk"])(
    "ana anahtar %j ise soru sormadan durur (spec 0110, AC-8)",
    async (twoFactorKey) => {
      for (const args of [[], ["kurtar"]]) {
        const { code, text, unused } = await run(GOOD, args, { twoFactorKey });
        expect(code).toBe(1);
        expect(text).toContain("TWO_FACTOR_KEY");
        expect(text).toContain("anahtar-uret");
        expect(unused).toBe(GOOD.length);
      }
      expect(await prisma.user.count()).toBe(0);
    },
  );

  it("hesap yazılamazsa yedek kod gösterilmez (spec 0110, AC-8)", async () => {
    // Aynı e-postayla hesap, komut sürerken başka yerden açılıyor.
    const { code, text } = await run([
      ...GOOD.slice(0, 4),
      async () => {
        await account(EMAIL, "İlk");
        return PASSWORD;
      },
      PASSWORD,
    ]);
    expect(code).toBe(1);
    expect(text).toContain("Bu e-postayla bir hesap var.");
    expect(text).not.toMatch(BACKUP_CODE);
    expect(await prisma.user.findMany()).toMatchObject([{ name: "İlk" }]);
  });

  it("topluca yapıştırılan yanıtlarda şifre görünmez (review L-2)", async () => {
    // Kod ekrandaki anahtara bağlı olduğu için ondan öncesi ve sonrası ayrı yapıştırılır.
    const { code, text } = await run([
      [EMAIL, "Yazar", "evet"].join("\r"),
      PHONE,
      [PASSWORD, PASSWORD].join("\r"),
    ]);
    expect(code).toBe(0);
    expect(text).toContain(EMAIL);
    expect(text).not.toContain(PASSWORD);
    expect(await login(EMAIL, PASSWORD)).not.toBeNull();
  });

  it.each(["\r", "\r\n"])(
    "sonunda Enter olmayan yapıştırmada şifre görünmez, kod sorusuna denk gelse de (review R2-L-1; %j)",
    async (separator) => {
      const { code, text } = await run([
        { raw: [[EMAIL, "Yazar", "evet", PASSWORD].join(separator)] },
        "",
        PHONE,
        PASSWORD,
        PASSWORD,
      ]);
      expect(code).toBe(0);
      expect(text).toContain(EMAIL);
      expect(text).not.toContain(PASSWORD);
      expect(await login(EMAIL, PASSWORD)).not.toBeNull();
    },
  );

  it("şifre yenilerken sonunda Enter olmayan yapıştırmada şifre görünmez (review R2-L-1)", async () => {
    await account(EMAIL, "Yazar", NEW_PASSWORD);
    const { code, text } = await run(
      [{ raw: [[EMAIL, "evet", PASSWORD].join("\r")] }, "", PASSWORD],
      ["sifre-yenile"],
    );
    expect(code).toBe(0);
    expect(text).toContain(EMAIL);
    expect(text).not.toContain(PASSWORD);
    expect(await login(EMAIL, PASSWORD)).not.toBeNull();
  });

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
        PHONE,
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
      PHONE,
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
    await account(EMAIL, "İlk");
    const { code, text } = await run([
      EMAIL.toUpperCase(),
      "İkinci",
      "evet",
      NEW_PASSWORD,
      NEW_PASSWORD,
    ]);
    expect(code).toBe(1);
    expect(text).toContain("Bu e-postayla bir hesap var.");
    expect(text).not.toContain("Anahtar:");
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
    const { text } = await run([], [], {
      url: "postgresql://biri:gizli@sunucu.example.com/canli",
    });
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
      {
        env: {
          ...process.env,
          DATABASE_URL: databaseUrl,
          TWO_FACTOR_KEY: KEY_VALUE,
        },
      },
    );
    let text = "";
    child.stderr.on("data", (chunk: Buffer) => (text += chunk.toString()));
    child.stdout.on("data", async (chunk: Buffer) => {
      text += chunk.toString();
      if (!chunk.toString().includes("Uygulamadaki kod")) return;
      child.stdin.end(`${await PHONE(text)}\n${PASSWORD}\n${PASSWORD}\n`);
    });
    child.stdin.write(`${EMAIL}\nYazar\nevet\n`);
    const code = await new Promise((resolve) => child.on("close", resolve));
    expect(text).toContain("Hesap açıldı.");
    expect(code).toBe(0);
    expect(text).not.toContain(PASSWORD);
    expect(await login(EMAIL, PASSWORD)).not.toBeNull();
  });
});

describe("günlük (spec 0110, AC-7, doğrulama V-1)", () => {
  it("komutlar günlüğe hiçbir şey, ekrana ana anahtarı yazmaz", async () => {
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
    const results = [];
    try {
      for (const [answers, args] of [
        [[EMAIL, "Yazar", "evet", PHONE, PASSWORD, PASSWORD], []],
        [[EMAIL, "evet", PHONE], ["kurtar"]],
        [[EMAIL, "evet", NEW_PASSWORD, NEW_PASSWORD], ["sifre-yenile"]],
        [[EMAIL, "evet", "0", "0", "0"], ["kurtar"]],
      ] as [Answer[], string[]][]) {
        results.push(await run(answers, args));
      }
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
    expect(results.map(({ code }) => code)).toEqual([0, 0, 0, 1]);
    expect(written).toEqual([]);
    for (const { text } of results) expect(text).not.toContain(KEY_VALUE);
  });
});

describe("ana anahtarın kaynağı (spec 0110, review L-1)", () => {
  // Betiği, içinde `.env.local` olan boş bir klasörde çalıştırır; hiçbir soruyu yanıtlamaz.
  async function start(file: string[], given: Record<string, string>) {
    const folder = await mkdtemp(join(tmpdir(), "ayar-"));
    await writeFile(join(folder, ".env.local"), file.join("\n"));
    const env: NodeJS.ProcessEnv = { ...process.env, ...given };
    for (const name of ["DATABASE_URL", "TWO_FACTOR_KEY"]) {
      if (!(name in given)) delete env[name];
    }
    try {
      const child = spawn(
        process.execPath,
        [
          createRequire(import.meta.url).resolve("tsx/cli"),
          resolve("scripts/hesap-olustur.ts"),
        ],
        { cwd: folder, env },
      );
      let text = "";
      child.stdout.on("data", (chunk: Buffer) => (text += chunk.toString()));
      child.stdin.end();
      const code = await new Promise((done) => child.on("close", done));
      return { code, text };
    } finally {
      await rm(folder, { recursive: true });
    }
  }
  const KEY_LINE = `TWO_FACTOR_KEY=${KEY_VALUE}`;

  // Bağlanılamayan bir adres; komut soru sorana kadar veritabanına gitmez.
  const REMOTE = "postgresql://biri:gizli@sunucu.invalid/canli";
  const LOCAL = databaseUrl;

  it.each([
    [
      "adres terminalden, anahtar dosyadan",
      [KEY_LINE],
      { DATABASE_URL: REMOTE },
    ],
    ["ikisi de dosyadan", [`DATABASE_URL=${REMOTE}`, KEY_LINE], {}],
    [
      "terminaldeki anahtar bozuk",
      [KEY_LINE],
      { DATABASE_URL: REMOTE, TWO_FACTOR_KEY: "bozuk" },
    ],
  ])(
    "uzak veritabanında %s: soru sormadan durur, yeni anahtar ürettirmez (review L-1, R2-L-1, R2-I-1)",
    async (_ad, file, given) => {
      const { code, text } = await start(file, given as Record<string, string>);
      expect(code).toBe(1);
      expect(text).toContain("uzak veritabanı");
      expect(text).toContain("Vercel'deki anahtarın aynısı olmalı");
      expect(text).not.toContain("anahtar-uret");
      expect(text).not.toContain("E-posta:");
      expect(text).not.toContain(KEY_VALUE);
    },
  );

  it.each([
    [
      "uzak, anahtar terminalden",
      [],
      { DATABASE_URL: REMOTE, TWO_FACTOR_KEY: KEY_VALUE },
    ],
    ["yerel, ikisi de dosyadan", [`DATABASE_URL=${LOCAL}`, KEY_LINE], {}],
    ["yerel, anahtar dosyadan", [KEY_LINE], { DATABASE_URL: LOCAL }],
  ])("%s: soruya geçer", async (_ad, file, given) => {
    const { text } = await start(file, given as Record<string, string>);
    expect(text).toContain("E-posta:");
  });
});

describe("şifre yenileme komutu (spec 0102, AC-7)", () => {
  const ANSWERS = [EMAIL, "evet", NEW_PASSWORD, NEW_PASSWORD];

  it("eski şifreyi ve o hesabın oturumlarını kapatır, öbür yazara dokunmaz", async () => {
    const other = "obur@example.com";
    const { backupCodes } = await account(EMAIL);
    const their = await account(other);
    const mine = [
      await fullLogin(EMAIL, backupCodes[0]),
      await fullLogin(EMAIL, backupCodes[1]),
    ];
    const theirs = await fullLogin(other, their.backupCodes[0]);
    expect([...mine, theirs]).not.toContain(null);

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

describe("kurtarma komutu (spec 0110, AC-9)", () => {
  const ANSWERS: Answer[] = [EMAIL, "evet", PHONE];
  const other = "obur@example.com";

  it("eski kurulumu, yedek kodları, oturumları ve kod adımlarını kapatır; şifreye ve öbür yazara dokunmaz", async () => {
    const old = await account(EMAIL);
    const their = await account(other);
    const session = await fullLogin(EMAIL, old.backupCodes[0]);
    const pending = await login(EMAIL, PASSWORD);
    const theirs = await fullLogin(other, their.backupCodes[0]);

    const { code, text } = await run(ANSWERS, ["kurtar"]);
    expect(code).toBe(0);
    expect(text).toContain("15 dakika bekle"); // review L-2

    const now = new Date();
    expect(await findSessionUser(prisma, session!, now)).toBeNull();
    expect(await findPendingSignIn(prisma, pending!, now)).toBeNull();
    expect(await findSessionUser(prisma, theirs!, now)).toMatchObject({
      email: other,
    });

    const next = new Date(now.getTime() + 30_000);
    expect(
      await fullLogin(EMAIL, await totp(old.secret, next), next),
    ).toBeNull();
    expect(await fullLogin(EMAIL, old.backupCodes[1])).toBeNull();
    const codes = text.match(BACKUP_CODE)!;
    expect(new Set(codes).size).toBe(10);
    expect(await fullLogin(EMAIL, codes[0])).not.toBeNull();
    expect(
      await fullLogin(EMAIL, await totp(shownSecret(text), next), next),
    ).not.toBeNull();
    expect(await fullLogin(other, their.backupCodes[1])).not.toBeNull();
  });

  it("kurulumu olmayan hesabı kurar", async () => {
    await account(EMAIL);
    await prisma.user.updateMany({
      data: { totpSecret: null, totpLastStep: null },
    });
    await prisma.backupCode.deleteMany();
    expect(await login(EMAIL, PASSWORD)).toBeNull();
    const { code, text } = await run(ANSWERS, ["kurtar"]);
    expect(code).toBe(0);
    expect(await fullLogin(EMAIL, text.match(BACKUP_CODE)![0])).not.toBeNull();
  });

  it.each([
    ["kayıtsız e-posta", ["yok@example.com", "evet"], "kayıtlı hesap yok"],
    ["onay yok", [EMAIL, "hayır"], "Onaylanmadı"],
    ["üç yanlış kod", [EMAIL, "evet", "0", "0", "0"], "Kod üç kez tutmadı"],
    ["yarıda kesme", [EMAIL, "evet"], "Vazgeçildi"],
  ])("%s: eski kurulum değişmez", async (_ad, answers, message) => {
    const old = await account(EMAIL);
    const { code, text } = await run(answers, ["kurtar"]);
    expect(code).toBe(1);
    expect(text.trimEnd().split("\n").at(-1)).toContain(message);
    expect(await fullLogin(EMAIL, old.backupCodes[0])).not.toBeNull();
  });
});

describe("ana anahtar üretme komutu (spec 0110, AC-11)", () => {
  it("veritabanı ve ayar olmadan çalışır; her seferinde farklı ve geçerli anahtar gösterir, dosya yazmaz", async () => {
    const folder = await mkdtemp(join(tmpdir(), "anahtar-"));
    const script = resolve("scripts/hesap-olustur.ts");
    const env = { ...process.env, DATABASE_URL: "", TWO_FACTOR_KEY: "" };
    const tsx = createRequire(import.meta.url).resolve("tsx/cli");
    try {
      const outputs = await Promise.all(
        [1, 2].map(() =>
          promisify(execFile)(process.execPath, [tsx, script, "anahtar-uret"], {
            cwd: folder,
            env,
          }),
        ),
      );
      const keys = outputs.map(
        ({ stdout }) => /^TWO_FACTOR_KEY=(.+)$/m.exec(stdout)![1],
      );
      expect(keys[0]).not.toBe(keys[1]);
      for (const key of keys) expect(() => readTwoFactorKey(key)).not.toThrow();
      expect(await readdir(folder)).toEqual([]);
    } finally {
      await rm(folder, { recursive: true });
    }
  });
});
