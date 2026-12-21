// Oturum yokken panel her ortamda kapalı (spec 0007, AC-7; SA-1).
// 3100: geliştirme sayfası ayarı açık; 3101: canlıdaki gibi ayarsız.
import { expect, test } from "@playwright/test";

for (const sunucu of ["http://localhost:3100", "http://localhost:3101"]) {
  test(`oturum yokken /yonetim içerik göndermeden girişe yönlendirir (${sunucu})`, async ({
    request,
    page,
  }) => {
    const response = await request.get(`${sunucu}/yonetim`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe("/yonetim/giris");
    // Ne sayfanın ne de panel yerleşiminin içeriği gider.
    const govde = await response.text();
    expect(govde).not.toContain("Gösterge Paneli");
    expect(govde).not.toContain("data-panel");

    // Giriş ekranı B-39'da gelir (bugün 404); bu test onun gelmesiyle değişmez.
    await page.goto(`${sunucu}/yonetim`);
    expect(page.url()).toBe(`${sunucu}/yonetim/giris`);
  });
}
