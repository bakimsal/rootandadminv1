// Hesap açma, şifre yenileme ve kurtarma komutu (spec 0102, R-1, R-7; spec 0110, R-7, R-8).
// Çalıştıran: scripts/hesap-olustur.ts.
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import type { Result } from "../../lib/result";
import type { PrismaClient } from "../db";
import {
  changePassword,
  createUser,
  resetTwoFactor,
  type TwoFactorSetup,
} from "./accounts";
import { emailSchema, passwordSchema } from "./password";
import { createTotpSecret, verifyTotp } from "./two-factor";
import { generateTwoFactorKey, readTwoFactorKey } from "./two-factor-key";

const MAX_NAME = 100;
const MAX_CODE_TRIES = 3;
const APP_NAME = "rootandadmin";
const CANCELLED_MESSAGE = "Vazgeçildi; hiçbir şey değişmedi.";
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

type Io = {
  input: NodeJS.ReadableStream & { isTTY?: boolean };
  output: NodeJS.WritableStream;
};

// Kullanıcıya tek satırda gösterilir.
class CommandError extends Error {}

// Bağlantı adresinden yalnız "yerel"/"uzak" ve veritabanının adı gösterilir; şifre ve sunucu adı gösterilmez.
function describeDatabase(databaseUrl: string): {
  remote: boolean;
  text: string;
} {
  const url = URL.canParse(databaseUrl) ? new URL(databaseUrl) : null;
  if (!url) throw new CommandError("DATABASE_URL okunamadı; .env.local'e bak.");
  const remote = !LOCAL_HOSTS.includes(url.hostname);
  const name = decodeURIComponent(url.pathname.slice(1));
  return {
    remote,
    text: `${remote ? "uzak" : "yerel"} veritabanı, adı "${name}"`,
  };
}

function createPrompter({ input, output }: Io) {
  let hidden = true;
  const echo = new Writable({
    write(chunk, _encoding, done) {
      if (!hidden) output.write(chunk);
      done();
    },
  });
  const lines = createInterface({
    input,
    output: echo,
    terminal: Boolean(input.isTTY),
    // Yukarı ok önceki satırı, yani şifreyi gösterirdi.
    historySize: 0,
  });
  // Topluca yapıştırılan yanıtlar, soruları sorulmadan gelir ve burada bekler. Aralarında şifre olabilir:
  // satır bitince yankı kapanır, bekleyen yanıtı olan soru yankıyı açmaz.
  const waiting: string[] = [];
  let resolveAnswer: ((answer: string | null) => void) | null = null;
  let closed = false;
  lines.on("line", (line) => {
    hidden = true;
    // Aynı anda gelen sonraki satır bu sorunun değil, sıradakinin yanıtıdır.
    const resolve = resolveAnswer;
    resolveAnswer = null;
    if (resolve) resolve(line);
    else waiting.push(line);
  });
  lines.on("close", () => {
    closed = true;
    resolveAnswer?.(null);
  });

  async function ask(question: string, secret = false): Promise<string> {
    const ready = waiting.shift();
    if (ready !== undefined) {
      output.write(`${question}\n`);
      return ready;
    }
    if (closed) throw new CommandError(CANCELLED_MESSAGE);
    const answered = new Promise<string | null>((resolve) => {
      resolveAnswer = resolve;
    });
    if (secret) {
      output.write(question);
    } else {
      hidden = false;
      lines.setPrompt(question);
      // `true`: yapıştırmanın yarım gelen parçasında imleç satırın sonunda kalsın.
      lines.prompt(true);
    }
    const answer = await answered;
    if (secret) output.write("\n");
    if (answer === null) throw new CommandError(CANCELLED_MESSAGE);
    return answer;
  }
  return { ask, close: () => lines.close() };
}

type Prompter = ReturnType<typeof createPrompter>;
type Say = (text: string) => void;

// Telefonu kurar ve ilk kodu doğrular; veritabanına yazmaz. Kod gizli sorulur: önceden yapıştırılmış bir
// şifre bu soruya denk gelse de ekrana çıkmaz.
async function setUpPhone(
  { ask }: Prompter,
  say: Say,
  email: string,
  now: () => Date,
): Promise<TwoFactorSetup> {
  const secret = createTotpSecret();
  say("");
  say("Telefonundaki doğrulama uygulamasında elle yeni hesap ekle:");
  say(`  Hesap adı: ${APP_NAME} (${email})`);
  say(`  Anahtar:   ${secret.match(/.{4}/g)!.join(" ")}`);
  say("  Tür:       zamana dayalı, 6 hane");
  for (let left = MAX_CODE_TRIES; left > 0; left--) {
    const code = await ask("Uygulamadaki kod (yazarken görünmez): ", true);
    const lastStep = await verifyTotp(secret, code, null, now());
    if (lastStep !== null) return { secret, lastStep };
    if (left > 1) say("Kod tutmadı; uygulamada o an görünen kodu yaz.");
  }
  throw new CommandError(
    "Kod üç kez tutmadı; hiçbir şey değişmedi. Telefonun saatini denetleyip komutu yeniden çalıştır.",
  );
}

async function askNewPassword({ ask }: Prompter): Promise<string> {
  const password = passwordSchema.safeParse(
    await ask("Şifre (yazarken görünmez): ", true),
  );
  if (!password.success) {
    throw new CommandError("Şifre 12–128 karakter olmalı.");
  }
  const again = passwordSchema.safeParse(
    await ask("Şifre, bir kez daha: ", true),
  );
  if (again.data !== password.data) {
    throw new CommandError("İki şifre aynı değil; komutu yeniden çalıştır.");
  }
  return password.data;
}

function valueOf<T>(result: Result<T>): T {
  if (!result.ok) throw new CommandError(result.error.message);
  return result.value;
}

function showBackupCodes(say: Say, codes: string[]) {
  say("Yedek kodlar (her biri bir kez, telefonun yokken):");
  for (const code of codes) say(`  ${code}`);
  say(
    "Bunlar bir daha gösterilmez: şifre yöneticine kaydet, telefonda tutma ve bu pencereyi kapat.",
  );
}

export const NEW_KEY_COMMAND = "anahtar-uret";
const COMMANDS = {
  create: "Yeni yazar hesabı",
  "sifre-yenile": "Şifre yenileme",
  kurtar: "Telefon kurulumunu yenileme",
};

// Veritabanına bağlanmaz, dosya yazmaz (spec 0110, AC-11).
export function printNewTwoFactorKey(output: NodeJS.WritableStream): void {
  output.write(
    [
      "Yeni ana anahtar (sohbete ve depoya yazma, şifre yöneticine kaydet):",
      `TWO_FACTOR_KEY=${generateTwoFactorKey()}`,
      "Yerelde .env.local dosyasına bu satırı ekle. Canlı için komutu yeniden çalıştır ve o anahtarı",
      "Vercel'in yalnız Production ortam değişkenlerine ekle; ikisi ayrı olmalı.",
      "Kullanımdaki bir anahtarı değiştirirsen hesaplar yeniden kurulana kadar (kurtar) giriş yapılamaz.",
      "",
    ].join("\n"),
  );
}

type Environment = {
  prisma: PrismaClient;
  databaseUrl: string;
  // TWO_FACTOR_KEY'in değeri.
  twoFactorKey: string | undefined;
  // Anahtar terminalde mi verildi, `.env.local`'den mi okundu?
  keyFromTerminal?: boolean;
  now?: () => Date;
};

// Çıkış kodunu döndürür. Bütün sorular bitmeden veritabanına yazılmaz.
export async function runAccountCommand(
  args: string[],
  {
    prisma,
    databaseUrl,
    twoFactorKey,
    keyFromTerminal,
    now = () => new Date(),
  }: Environment,
  io: Io,
): Promise<number> {
  const say: Say = (text) => void io.output.write(`${text}\n`);
  const prompter = createPrompter(io);
  try {
    const command = args[0] === undefined ? "create" : args[0];
    // Parametreler komut geçmişinde kalır; verileni ekrana da yazma.
    if (
      args.length > 1 ||
      (args.length === 1 && command !== "sifre-yenile" && command !== "kurtar")
    ) {
      throw new CommandError(
        'Bilgiler parametreyle verilmez; komut sorar. Yalnız "sifre-yenile", "kurtar" ya da "anahtar-uret" eklenebilir.',
      );
    }
    say(COMMANDS[command as keyof typeof COMMANDS]);
    const database = describeDatabase(databaseUrl);
    say(`Yazılacak yer: ${database.text}`);
    const readKey = () => {
      try {
        // `.env.local`'deki yerel anahtarla yazılan canlı hesapla giriş yapılamaz (review L-1, R2-I-1).
        return readTwoFactorKey(
          database.remote && !keyFromTerminal ? undefined : twoFactorKey,
        );
      } catch (error) {
        throw new CommandError(
          database.remote
            ? "Uzak veritabanı için TWO_FACTOR_KEY'i de terminalde ver; Vercel'deki anahtarın aynısı olmalı, yenisini üretme."
            : (error as Error).message,
        );
      }
    };
    const key = command === "sifre-yenile" ? null : readKey();

    const parsed = emailSchema.safeParse(await prompter.ask("E-posta: "));
    if (!parsed.success) {
      throw new CommandError("E-posta geçersiz; ad@alan.com gibi yaz.");
    }
    const email = parsed.data;
    let name = "";
    if (command === "create") {
      name = (await prompter.ask("Ad Soyad: ")).trim();
      if (!name || name.length > MAX_NAME) {
        throw new CommandError(`Ad 1–${MAX_NAME} karakter olmalı.`);
      }
    }
    // Şifreden önce sorulur: sonra görünür bir soru kalırsa silinen şifre Ctrl+Y ile geri getirilebilir.
    if ((await prompter.ask('Onaylamak için "evet" yaz: ')).trim() !== "evet") {
      throw new CommandError("Onaylanmadı; hiçbir şey değişmedi.");
    }

    if (!key) {
      const password = await askNewPassword(prompter);
      valueOf(await changePassword(prisma, { email, password }));
      say(
        "Şifre yenilendi; bu hesabın bütün oturumları kapandı. Az önce çok sayıda hatalı deneme yaptıysan giriş için 15 dakika bekle.",
      );
      return 0;
    }

    // Telefon boşuna kurulmasın.
    const exists = (await prisma.user.count({ where: { email } })) > 0;
    if (command === "create" && exists) {
      throw new CommandError("Bu e-postayla bir hesap var.");
    }
    if (command === "kurtar" && !exists) {
      throw new CommandError("Bu e-postayla kayıtlı hesap yok.");
    }
    const setup = await setUpPhone(prompter, say, email, now);
    if (command === "kurtar") {
      const codes = valueOf(await resetTwoFactor(prisma, key, email, setup));
      say(
        "Kurulum yenilendi; eski telefon ve yedek kodlar geçersiz, bütün oturumlar kapandı. Az önce çok sayıda hatalı kod denendiyse giriş için 15 dakika bekle.",
      );
      showBackupCodes(say, codes);
    } else {
      const password = await askNewPassword(prompter);
      const account = { email, name, password };
      const codes = valueOf(await createUser(prisma, key, account, setup));
      say("Hesap açıldı.");
      showBackupCodes(say, codes);
    }
    return 0;
  } catch (error) {
    // Beklenmeyen hatanın metni bağlantı bilgisi taşıyabilir; gösterilmez.
    say(
      error instanceof CommandError
        ? error.message
        : "Veritabanına yazılamadı; hiçbir şey değişmedi. Bağlantıyı ve migration'ları denetle.",
    );
    return 1;
  } finally {
    prompter.close();
  }
}
