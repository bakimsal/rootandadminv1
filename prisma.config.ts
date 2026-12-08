import { config } from "dotenv";
import { defineConfig } from "prisma/config";
import { cliDatabaseUrl } from "./prisma/database-url";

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
    // Neon'da havuzsuz adres yalnız Vercel derlemesinde; yerelde ve CI'da DATABASE_URL (spec 0005, M-1).
    url: cliDatabaseUrl(),
  },
});
