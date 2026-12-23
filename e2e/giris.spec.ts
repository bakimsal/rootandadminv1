// Panelin oturumla açılması ve "Çıkış Yap" (spec 0102). Giriş ekranı B-39'da gelene kadar oturum doğrudan
// veritabanında açılır.
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createUser } from "../src/modules/auth/accounts";
import {
  createSession,
  deleteSession,
  SESSION_COOKIE,
} from "../src/modules/auth/sessions";
import { createPrismaClient, type PrismaClient } from "../src/modules/db";

const KAPALI = "http://localhost:3101"; // veritabanına ulaşamaz
const AD = "Zeynep Uçtanuca";
// Aynı anda çalışan test süreçleri birbirinin hesabını silmesin.
const EPOSTA = `zeynep-${randomUUID()}@example.com`;
const SAAT = 60 * 60 * 1000;

let prisma: PrismaClient;
let kullaniciId: string;

test.beforeAll(async () => {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL yok; `npm run test:e2e` kullan.");
  prisma = createPrismaClient(url);
  await createUser(prisma, {
    email: EPOSTA,
    name: AD,
    password: "uçtan uca şifre",
  });
  const user = await prisma.user.findUniqueOrThrow({
    where: { email: EPOSTA },
  });
  kullaniciId = user.id;
});

test.afterAll(async () => {
  await prisma?.user.deleteMany({ where: { email: EPOSTA } });
  await prisma?.$disconnect();
});

async function oturumAc(now = new Date()) {
  const { token } = await createSession(
    prisma,
    kullaniciId,
    { remember: false, ip: "203.0.113.7", userAgent: "e2e" },
    now,
  );
  return token;
}

// Playwright'ın `addCookies`'i `__Host-` çerezini yazamıyor; tarayıcı onu gerçek bir yanıttan alır.
// Çerez porta bağlı değildir, bu yüzden localhost'un başka portundan yazılabilir.
async function cerezYaz(context: BrowserContext, token: string) {
  const sunucu = createServer((_istek, yanit) => {
    yanit.setHeader(
      "set-cookie",
      `${SESSION_COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax`,
    );
    yanit.end("tamam");
  }).listen(0);
  const page = await context.newPage();
  await page.goto(
    `http://localhost:${(sunucu.address() as AddressInfo).port}/`,
  );
  await page.close();
  sunucu.closeAllConnections();
  sunucu.close();
}

const cerezVar = async (context: BrowserContext) =>
  (await context.cookies()).some(({ name }) => name === SESSION_COOKIE);

async function panelAc(context: BrowserContext, page: Page) {
  const token = await oturumAc();
  await cerezYaz(context, token);
  await page.goto("/yonetim");
  await expect(
    page.getByRole("heading", { name: "Gösterge Paneli" }),
  ).toBeVisible();
  return token;
}

const cikis = (page: Page) =>
  page.locator("button:visible", { hasText: "Çıkış Yap" });

// Tarayıcının geçmişinde aynı belgeden iki panel sayfası olsun.
const gecmisEkle = (page: Page) =>
  page.evaluate(() => window.history.pushState(null, "", "/yonetim?sayfa=2"));

// Next.js ile bizim geçişimiz aynı adrese üst üste gidebilir; `waitForURL` kesilen ilkini hata sayar.
async function giriseGitti(page: Page) {
  await expect(page).toHaveURL(/\/yonetim\/giris$/);
  await page.waitForLoadState("networkidle");
}

async function geriTusuPaneliGostermez(page: Page) {
  await page.goBack();
  await giriseGitti(page);
  await expect(page.locator("[data-panel]")).toHaveCount(0);
  await expect(page.getByText(AD)).toHaveCount(0);
}

const PANEL_IZLERI = [AD, EPOSTA, "data-panel", "Çıkış Yap", "Yöneti"];

test.describe("panel yalnız geçerli oturumla açılır (AC-1)", () => {
  test("geçerli oturum yazarın adını gösterir, e-postasını göndermez", async ({
    context,
    page,
  }) => {
    await panelAc(context, page);
    await expect(page.locator("aside").getByText(AD)).toBeVisible();
    const html = await page.content();
    expect(html).not.toContain(EPOSTA);
    expect(html).not.toContain(kullaniciId);
  });

  for (const [hal, jeton] of [
    ["bozuk", async () => "bozuk"],
    ["bilinmeyen", async () => "A".repeat(43)],
    ["süresi dolmuş", () => oturumAc(new Date(Date.now() - 12 * SAAT - 1000))],
    [
      "kapatılmış",
      async () => {
        const token = await oturumAc();
        await deleteSession(prisma, token);
        return token;
      },
    ],
  ] as [string, () => Promise<string>][]) {
    test(`${hal} oturum içerik almadan girişe yönlenir`, async ({
      request,
    }) => {
      const cookie = `${SESSION_COOKIE}=${await jeton()}`;
      for (const [yol, ek] of [
        ["/yonetim", {}],
        ["/yonetim?_rsc", { rsc: "1" }],
      ] as [string, Record<string, string>][]) {
        const yanit = await request.get(yol, {
          headers: { cookie, ...ek },
          maxRedirects: 0,
        });
        const metin = `${JSON.stringify(yanit.headers())}${await yanit.text()}`;
        expect(metin).toContain("/yonetim/giris");
        for (const iz of PANEL_IZLERI) expect(metin).not.toContain(iz);
      }
    });
  }

  test("veritabanına ulaşılamazken geçerli çerez de panel açmaz", async ({
    request,
  }) => {
    const yanit = await request.get(`${KAPALI}/yonetim`, {
      headers: { cookie: `${SESSION_COOKIE}=${await oturumAc()}` },
      maxRedirects: 0,
    });
    expect(yanit.status()).toBe(500);
    const metin = await yanit.text();
    for (const iz of PANEL_IZLERI) expect(metin).not.toContain(iz);
  });
});

test.describe("Çıkış Yap", () => {
  for (const en of [1440, 375]) {
    test(`${en} px: yalnız bu cihazın oturumunu kapatır, geri tuşu paneli göstermez (AC-8)`, async ({
      context,
      page,
      request,
    }) => {
      await page.setViewportSize({ width: en, height: 800 });
      const token = await panelAc(context, page);
      const obur = await oturumAc();
      await gecmisEkle(page);
      if (en < 1024) {
        await page.getByRole("button", { name: "Yönetim menüsünü aç" }).click();
      }
      await cikis(page).click();
      await giriseGitti(page);
      expect(await cerezVar(context)).toBe(false);

      const ac = (jeton: string) =>
        request.get("/yonetim", {
          headers: { cookie: `${SESSION_COOKIE}=${jeton}` },
          maxRedirects: 0,
        });
      expect((await ac(token)).status()).toBe(307);
      expect((await ac(obur)).status()).toBe(200);

      await geriTusuPaneliGostermez(page);
    });
  }

  test("oturum başka yerden kapanmışsa da girişe götürür (AC-8)", async ({
    context,
    page,
  }) => {
    const token = await panelAc(context, page);
    await gecmisEkle(page);
    await deleteSession(prisma, token);
    await cikis(page).click();
    await giriseGitti(page);
    await expect(page.locator("[data-panel]")).toHaveCount(0);
    await geriTusuPaneliGostermez(page);
  });

  test("olmazsa panelde kalır, duyurur ve yeniden denenir; sürerken ikinci basış sayılmaz (AC-9)", async ({
    context,
    page,
  }) => {
    await panelAc(context, page);
    let istek = 0;
    let bitir = () => {};
    const bekle = new Promise<void>((tamam) => (bitir = tamam));
    await page.route("**/yonetim", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      istek++;
      await bekle;
      await route.abort();
    });
    const dugme = cikis(page);
    await dugme.click();
    await expect(dugme).toHaveAttribute("aria-disabled", "true");
    await dugme.click({ force: true });
    await dugme.press("Enter");
    bitir();

    const uyari = page.locator("aside").getByRole("alert");
    await expect(uyari).toHaveText("Çıkış yapılamadı. Tekrar dene.");
    await expect(dugme).toHaveAttribute("aria-disabled", "false");
    await expect(dugme).toBeFocused();
    expect(istek).toBe(1);
    expect(page.url()).toMatch(/\/yonetim$/);

    // Sunucu hatası da aynı sonucu verir.
    await page.unroute("**/yonetim");
    await page.route("**/yonetim", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 500, body: "" })
        : route.fallback(),
    );
    await dugme.click();
    await expect(uyari).toBeVisible();

    await page.unroute("**/yonetim");
    await dugme.click();
    await giriseGitti(page);
    expect(await cerezVar(context)).toBe(false);
  });
});
