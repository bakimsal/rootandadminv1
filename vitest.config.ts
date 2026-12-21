import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          // Yeni bir test klasörü için bu dosyaya dokunmak gerekmez (spec 0007, AC-10).
          include: ["{src,app,test,scripts}/**/*.test.{ts,tsx}"],
          exclude: ["**/*.int.test.ts"],
          // testing.md (Determinism): testler makinenin saat diliminden bağımsız.
          env: { TZ: "UTC" },
        },
      },
      {
        test: {
          name: "integration",
          include: ["{src,test}/**/*.int.test.ts"],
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
