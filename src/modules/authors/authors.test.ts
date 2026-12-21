import { expect, it } from "vitest";
import { yazarProfili } from "./index";

it("taslak profil uydurmaz (spec 0007, AC-6)", async () => {
  await expect(yazarProfili("yok")).resolves.toBeNull();
});
