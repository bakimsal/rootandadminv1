// Veri modeli ile migration'lar uyuşuyor mu (spec 0007, AC-4): global-setup bütün migration'ları geçici
// veritabanına uygular; prisma/schema ile arasında fark varsa bir migration unutulmuş ya da çakışmıştır.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { expect, inject, it } from "vitest";

it("migration'lar uygulanınca veritabanı prisma/schema ile aynı", () => {
  const prismaCli = createRequire(import.meta.url).resolve(
    "prisma/build/index.js",
  );
  const result = spawnSync(
    process.execPath,
    [
      prismaCli,
      "migrate",
      "diff",
      "--from-config-datasource",
      "--to-schema",
      "prisma/schema",
      "--exit-code",
    ],
    {
      env: { ...process.env, DATABASE_URL: inject("databaseUrl") },
      encoding: "utf8",
    },
  );

  // 0: fark yok, 1: komut hatası, 2: fark var.
  expect(
    result.status,
    `Veri modeli migration'larla uyuşmuyor; \`npm run db:migrate\` ile migration üret (docs/ekip-plani.md, K-1).\n${result.stdout}${result.stderr}`,
  ).toBe(0);
});
