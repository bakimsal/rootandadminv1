import { expect, it } from "vitest";
import { siteAyarlari } from "./index";

it("taslak yalnız varsayılan ayarları döner (spec 0007, AC-6)", async () => {
  await expect(siteAyarlari()).resolves.toMatchObject({
    siteAdi: "rootandadmin",
    sayfaBasinaIcerik: 10,
    otomatikOkumaSuresi: true,
  });
});
