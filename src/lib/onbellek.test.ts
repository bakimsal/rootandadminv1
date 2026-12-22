import { expect, it } from "vitest";
import { icerikDegisti } from "./onbellek";

it("taslak sessizce tamamlanır (spec 0007, AC-6)", async () => {
  await expect(icerikDegisti("BLOG", "yeni", "eski")).resolves.toBeUndefined();
});
