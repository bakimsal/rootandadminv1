// Uçtan uca testleri kendi geçici veritabanıyla çalıştırır (spec 0003, AC-9).
// Geliştiricinin yerel veritabanına dokunmaz; bitince kapsayıcıyı kaldırır.
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from "@testcontainers/postgresql";
import { createPrismaClient, PostStatus, PostType } from "../../src/modules/db";

const require = createRequire(import.meta.url);
const DAY_MS = 24 * 60 * 60 * 1000;

let container: StartedPostgreSqlContainer;
try {
  container = await new PostgreSqlContainer("postgres:18.7").start();
} catch (error) {
  console.error(
    "Uçtan uca testler Docker gerektirir: geçici PostgreSQL başlatılamadı. Docker Desktop'ın çalıştığından emin ol.",
  );
  console.error(error);
  process.exit(1);
}

let exitCode = 1;
try {
  const databaseUrl = container.getConnectionUri();
  const env = { ...process.env, DATABASE_URL: databaseUrl };

  execFileSync(
    process.execPath,
    [require.resolve("prisma/build/index.js"), "migrate", "deploy"],
    { env, stdio: "inherit" },
  );

  // Bilinen e2e verisi; slug'lar yerel örnek veride yok, yani yanlış veritabanına bağlanılırsa testler kırmızı olur.
  const prisma = createPrismaClient(databaseUrl);
  try {
    await prisma.post.createMany({
      data: [
        {
          type: PostType.BLOG,
          slug: "e2e-yayinda",
          title: "E2E yayımlanmış yazı",
          status: PostStatus.PUBLISHED,
          publishedAt: new Date("2026-12-06T22:30:00Z"),
        },
        {
          type: PostType.BLOG,
          slug: "e2e-taslak",
          title: "E2E gizli taslak yazı",
          status: PostStatus.DRAFT,
          publishedAt: null,
        },
        {
          type: PostType.BLOG,
          slug: "e2e-zamanlanmis",
          title: "E2E gizli zamanlanmış yazı",
          status: PostStatus.SCHEDULED,
          publishedAt: new Date(Date.now() + 7 * DAY_MS),
        },
        {
          type: PostType.NEWS,
          slug: "e2e-haber",
          title: "E2E yalnız haber",
          status: PostStatus.PUBLISHED,
          publishedAt: new Date("2026-12-06T22:30:00Z"),
        },
      ],
    });
  } finally {
    await prisma.$disconnect();
  }

  // Paket `cli.js`'i dışa açmıyor; yolu package.json'daki `bin` alanından buluyoruz.
  const playwrightCli = join(
    dirname(require.resolve("@playwright/test/package.json")),
    "cli.js",
  );
  const result = spawnSync(
    process.execPath,
    [playwrightCli, "test", ...process.argv.slice(2)],
    { env, stdio: "inherit" },
  );
  exitCode = result.status ?? 1;
} finally {
  await container.stop();
}

process.exit(exitCode);
