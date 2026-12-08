// `npm run db:seed` (prisma db seed) ile çalışır. Prisma'ya yalnız src/modules/db üzerinden erişir.
import { config } from "dotenv";
import { seedExamplePosts } from "../src/modules/content/seed";
import { createPrismaClient } from "../src/modules/db";

config({ path: ".env.local", quiet: true });

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL tanımlı değil (.env.local).");
}

const prisma = createPrismaClient(url);
try {
  await seedExamplePosts(prisma, new Date());
  console.log("Örnek içerik yüklendi: 3 kayıt.");
} finally {
  await prisma.$disconnect();
}
