import type { Page } from "@playwright/test";

// Panel testlerinin giriş yardımcısı (Şerit A, docs/ekip-plani.md K-13); içi B-39'da dolar.
export const girisYap: (page: Page) => Promise<void> = async () => {
  throw new Error("girisYap henüz yok: giriş ekranları B-39 ile gelir.");
};
