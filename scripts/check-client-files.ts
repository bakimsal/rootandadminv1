// FD-4 (spec 0004, A-3): "use client" ile başlayan her dosya *.client.ts / *.client.tsx adını taşır;
// dependency-cruiser bu adla tarayıcı dosyalarının modülleri içe aktarmasını yasaklar.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const SOURCE_FILE = /\.(ts|tsx)$/;
const CLIENT_FILE = /\.client\.tsx?$/;
const SKIPPED_DIRS = new Set(["node_modules", "generated", ".next"]);

// İlk ifade "use client" mı? Baştaki boşluk ve yorumlar atlanır.
export function startsWithUseClient(source: string): boolean {
  const code = source
    .replace(/^﻿/, "")
    .replace(/^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*/, "");
  return /^["']use client["']/.test(code);
}

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) yield* walk(join(dir, entry.name));
    } else if (SOURCE_FILE.test(entry.name)) {
      yield join(dir, entry.name);
    }
  }
}

export function findMisnamedClientFiles(
  roots: string[],
  base = process.cwd(),
): string[] {
  const misnamed: string[] = [];
  for (const root of roots) {
    for (const file of walk(join(base, root))) {
      if (
        !CLIENT_FILE.test(file) &&
        startsWithUseClient(readFileSync(file, "utf8"))
      ) {
        misnamed.push(relative(base, file).replaceAll("\\", "/"));
      }
    }
  }
  return misnamed;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const misnamed = findMisnamedClientFiles(["app", "src"]);
  for (const file of misnamed) {
    const expected = file.replace(/\.(tsx?)$/, ".client.$1");
    console.error(
      `FD-4 — "use client" ile başlayan dosya *.client.ts(x) adını taşımalı: ${file} → ${expected} (docs/architecture.md)`,
    );
  }
  process.exit(misnamed.length > 0 ? 1 : 0);
}
