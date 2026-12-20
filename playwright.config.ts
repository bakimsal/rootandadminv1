import { defineConfig, devices } from "@playwright/test";

// `npm run test:e2e` (test/e2e/run.ts) DATABASE_URL'i geçici veritabanına yöneltir.
// 3100: gerçek (geçici) veritabanı, bileşen sayfası açık; 3101: erişilemez veritabanı (spec 0003, AC-8).
// `next start` derlenmiş çıktıyı kullanır; doğrulama komutunda derleme bu adımdan önce gelir.
const nextBin = "node node_modules/next/dist/bin/next";

export default defineConfig({
  testDir: "e2e",
  reporter: "list",
  globalTimeout: 180_000,
  use: { baseURL: "http://localhost:3100" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: `${nextBin} start -p 3100`,
      url: "http://localhost:3100/",
      reuseExistingServer: false,
      timeout: 60_000,
      // Bileşen sayfası yalnız burada açık; 3101'de kapalı (canlıdaki gibi) — spec 0006, AC-4/AC-5.
      env: { BILESEN_SAYFASI: "1" },
    },
    {
      command: `${nextBin} start -p 3101`,
      url: "http://localhost:3101/",
      reuseExistingServer: false,
      timeout: 60_000,
      env: { DATABASE_URL: "postgresql://e2e:e2e@127.0.0.1:1/yok" },
    },
  ],
});
