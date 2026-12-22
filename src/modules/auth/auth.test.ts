import { expect, it } from "vitest";
import { requireSession } from "./index";

it("oturum yokken panel her zaman girişe yönlendirir (spec 0007, R-6)", async () => {
  await expect(requireSession()).rejects.toMatchObject({
    digest: expect.stringContaining("/yonetim/giris"),
  });
});
