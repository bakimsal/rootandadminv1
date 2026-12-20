import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: [
            "src/**/*.test.ts",
            "test/architecture/**/*.test.ts",
            "test/smoke/**/*.test.ts",
            "test/config/**/*.test.ts",
            "test/tooling/**/*.test.ts",
          ],
          exclude: ["src/**/*.int.test.ts"],
          // testing.md (Determinism): testler makinenin saat diliminden bağımsız.
          env: { TZ: "UTC" },
        },
      },
      {
        test: {
          name: "integration",
          include: ["src/**/*.int.test.ts"],
          globalSetup: ["test/integration/global-setup.ts"],
          // testing.md (Determinism): testler makinenin saat diliminden bağımsız.
          env: { TZ: "UTC" },
          // Test dosyaları aynı geçici veritabanını paylaşır; sırayla çalışsınlar.
          fileParallelism: false,
          testTimeout: 30_000,
        },
      },
    ],
  },
});
