import { expect, it, vi } from "vitest";
import { kategoriGetir, yayindakiKategoriler } from "./public";

vi.mock("server-only", () => ({}));

it("taslak kategori uydurmaz (spec 0007, AC-6)", async () => {
  await expect(yayindakiKategoriler()).resolves.toEqual([]);
  await expect(kategoriGetir("yok")).resolves.toBeNull();
});
