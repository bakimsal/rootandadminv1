import { expect, it } from "vitest";
import { icerikSilindi, kullanimlariGuncelle, medyaGetir } from "./index";

it("taslak medya uydurmaz (spec 0007, AC-6)", async () => {
  await expect(medyaGetir("yok")).resolves.toBeNull();
  await expect(kullanimlariGuncelle("i", ["m"])).resolves.toBeUndefined();
  await expect(icerikSilindi("i")).resolves.toBeUndefined();
});
