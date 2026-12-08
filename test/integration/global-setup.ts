// Entegrasyon testleri için geçici PostgreSQL (spec 0002, AC-7, AC-9).
// Geliştiricinin yerel veritabanına dokunmaz; bitince kapsayıcıyı kaldırır.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

export default async function setup(project: TestProject) {
  let container: StartedPostgreSqlContainer;
  try {
    container = await new PostgreSqlContainer("postgres:18.7").start();
  } catch (error) {
    throw new Error(
      "Entegrasyon testleri Docker gerektirir: geçici PostgreSQL başlatılamadı. Docker Desktop'ın çalıştığından emin ol.",
      { cause: error },
    );
  }

  const databaseUrl = container.getConnectionUri();
  try {
    // Kabuk kullanmadan Prisma CLI'yi doğrudan Node ile çalıştır.
    const prismaCli = createRequire(import.meta.url).resolve(
      "prisma/build/index.js",
    );
    execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], {
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: "inherit",
    });
  } catch (error) {
    await container.stop();
    throw error;
  }

  project.provide("databaseUrl", databaseUrl);

  return async () => {
    await container.stop();
  };
}
