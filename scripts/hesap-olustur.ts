// Yazar hesabı komutu (spec 0102, R-1, R-7; spec 0110, R-7, R-8); siteden kayıt olunmaz.
//   npx tsx scripts/hesap-olustur.ts                hesap açar, telefonu kurar
//   npx tsx scripts/hesap-olustur.ts sifre-yenile   şifre yeniler, hesabın oturumlarını kapatır
//   npx tsx scripts/hesap-olustur.ts kurtar         telefon kurulumunu ve yedek kodları yeniler
//   npx tsx scripts/hesap-olustur.ts anahtar-uret   yeni bir ana anahtar gösterir, hiçbir yere yazmaz
import { config } from "dotenv";
import {
  NEW_KEY_COMMAND,
  printNewTwoFactorKey,
  runAccountCommand,
} from "../src/modules/auth/hesap-komutu";
import { createPrismaClient } from "../src/modules/db";

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === NEW_KEY_COMMAND) {
  printNewTwoFactorKey(process.stdout);
  process.exit(0);
}

// Adres terminalde verildiyse (canlı) ana anahtar da oradan gelmeli: `.env.local`'deki yerel anahtarla yazılan
// canlı hesapla giriş yapılamaz (spec 0110 review L-1).
const urlFromTerminal = Boolean(process.env.DATABASE_URL);
const keyFromTerminal = process.env.TWO_FACTOR_KEY;
config({ path: ".env.local", quiet: true });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL tanımlı değil (.env.local).");
  process.exit(1);
}

const prisma = createPrismaClient(url);
try {
  process.exitCode = await runAccountCommand(
    args,
    {
      prisma,
      databaseUrl: url,
      twoFactorKey: urlFromTerminal
        ? keyFromTerminal
        : process.env.TWO_FACTOR_KEY,
    },
    { input: process.stdin, output: process.stdout },
  );
} finally {
  await prisma.$disconnect();
}
