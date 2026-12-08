import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Prisma 7 ortam dosyalarını kendisi okumaz. Önceden tanımlı değişkenler (testler, CI) ezilmez.
config({ path: ".env.local", quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // `prisma generate` bağlantı gerektirmez; temiz klonda DATABASE_URL olmadan da çalışsın.
    // Neon'da migration'lar havuzsuz adresle çalışır (spec 0005); yerelde ve CI'da yalnız DATABASE_URL var.
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
