// Hesap açma ve şifre yenileme komutu (spec 0102, R-1, R-7). Çalıştıran: scripts/hesap-olustur.ts.
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import type { Result } from "../../lib/result";
import type { PrismaClient } from "../db";
import { changePassword, createUser } from "./accounts";
import { emailSchema, passwordSchema } from "./password";

const MAX_NAME = 100;
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

type Io = {
  input: NodeJS.ReadableStream & { isTTY?: boolean };
  output: NodeJS.WritableStream;
};

// Kullanıcıya tek satırda gösterilir.
class CommandError extends Error {}

// Bağlantı adresinden yalnız "yerel"/"uzak" ve veritabanının adı gösterilir; şifre ve sunucu adı gösterilmez.
function describeDatabase(databaseUrl: string): string {
  const url = URL.canParse(databaseUrl) ? new URL(databaseUrl) : null;
  if (!url) throw new CommandError("DATABASE_URL okunamadı; .env.local'e bak.");
  const place = LOCAL_HOSTS.includes(url.hostname) ? "yerel" : "uzak";
  return `${place} veritabanı, adı "${decodeURIComponent(url.pathname.slice(1))}"`;
}

function createPrompter({ input, output }: Io) {
  let hidden = false;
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
  const reader = lines[Symbol.asyncIterator]();

  async function ask(question: string, secret = false): Promise<string> {
    hidden = false;
    lines.setPrompt(question);
    lines.prompt();
    hidden = secret;
    const { value, done } = await reader.next();
    if (secret) output.write("\n");
    hidden = false;
    if (done) throw new CommandError("Vazgeçildi; hiçbir şey değişmedi.");
    return value;
  }
  return { ask, close: () => lines.close() };
}

// Çıkış kodunu döndürür. Bütün sorular bitmeden veritabanına yazılmaz.
export async function runAccountCommand(
  args: string[],
  prisma: PrismaClient,
  databaseUrl: string,
  io: Io,
): Promise<number> {
  const say = (text: string) => io.output.write(`${text}\n`);
  const prompter = createPrompter(io);
  try {
    const renew = args[0] === "sifre-yenile";
    // Parametreler komut geçmişinde kalır; verileni ekrana da yazma.
    if (args.length > (renew ? 1 : 0)) {
      throw new CommandError(
        'Bilgiler parametreyle verilmez; komut sorar. Şifre yenilemek için yalnız "sifre-yenile" ekle.',
      );
    }
    say(renew ? "Şifre yenileme" : "Yeni yazar hesabı");
    say(`Yazılacak yer: ${describeDatabase(databaseUrl)}`);

    const email = emailSchema.safeParse(await prompter.ask("E-posta: "));
    if (!email.success) {
      throw new CommandError("E-posta geçersiz; ad@alan.com gibi yaz.");
    }
    let name = "";
    if (!renew) {
      name = (await prompter.ask("Ad Soyad: ")).trim();
      if (!name || name.length > MAX_NAME) {
        throw new CommandError(`Ad 1–${MAX_NAME} karakter olmalı.`);
      }
    }
    const password = passwordSchema.safeParse(
      await prompter.ask("Şifre (yazarken görünmez): ", true),
    );
    if (!password.success) {
      throw new CommandError("Şifre 12–128 karakter olmalı.");
    }
    const again = passwordSchema.safeParse(
      await prompter.ask("Şifre, bir kez daha: ", true),
    );
    if (again.data !== password.data) {
      throw new CommandError("İki şifre aynı değil; komutu yeniden çalıştır.");
    }
    if ((await prompter.ask('Onaylamak için "evet" yaz: ')).trim() !== "evet") {
      throw new CommandError("Onaylanmadı; hiçbir şey değişmedi.");
    }

    const credentials = { email: email.data, password: password.data };
    const result: Result<null> = renew
      ? await changePassword(prisma, credentials)
      : await createUser(prisma, { ...credentials, name });
    if (!result.ok) throw new CommandError(result.error.message);
    say(
      renew
        ? "Şifre yenilendi; bu hesabın bütün oturumları kapandı."
        : "Hesap açıldı.",
    );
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
