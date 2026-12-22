// Yazar hesabı komutu (spec 0102, R-1, R-7); siteden kayıt olunmaz.
//   npx tsx scripts/hesap-olustur.ts                hesap açar
//   npx tsx scripts/hesap-olustur.ts sifre-yenile   şifre yeniler, hesabın oturumlarını kapatır
import { config } from "dotenv";
import { runAccountCommand } from "../src/modules/auth/hesap-komutu";
import { createPrismaClient } from "../src/modules/db";

config({ path: ".env.local", quiet: true });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL tanımlı değil (.env.local).");
  process.exit(1);
}

const prisma = createPrismaClient(url);
try {
  process.exitCode = await runAccountCommand(
    process.argv.slice(2),
    prisma,
    url,
    { input: process.stdin, output: process.stdout },
  );
} finally {
  await prisma.$disconnect();
}
