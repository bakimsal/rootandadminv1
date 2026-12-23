# Testing

## The verification command

`npm run verify` answers "is this good?" for people, agents and CI alike. It runs every step below
and fails on the first red one. A faster variant for the inner loop may exist; only the full command
counts as proof.

| Step | Command | Fast? |
|---|---|---|
| Tip kontrolü | `next typegen && tsc --noEmit` (`npm run typecheck`) | evet |
| Lint ve biçim | `eslint . --max-warnings=0` (`npm run lint`) ve `prettier --check .` (`npm run format:check`) | evet |
| Mimari sınırlar (FD-1…FD-4) ve ham renk yasağı | `depcruise app src prisma test e2e --config .dependency-cruiser.cjs` + `tsx scripts/check-client-files.ts` + `tsx scripts/check-raw-colors.ts` (`npm run arch`) | evet |
| Dosya sahipliği (şerit denetimi) | `tsx scripts/check-lanes.ts` (`npm run lanes`) | evet |
| Birim testleri | `vitest run --project unit` (`npm run test:unit`) | evet |
| Bağımlılık açıkları | `npm audit --audit-level=high` | hayır |
| Entegrasyon testleri | `vitest run --project integration` (`npm run test:int`; Testcontainers ile geçici `postgres:18.7`, `prisma migrate deploy`, bitince kaldırılır) | hayır |
| Derleme | `next build` | hayır |
| Uçtan uca testler | `tsx test/e2e/run.ts` (`npm run test:e2e`; geçici `postgres:18.7` + bilinen e2e verisi, `next start` 3100 (bileşen sayfası açık) ve erişilemez veritabanlı 3101 (kapalı), Playwright/Chromium; bileşen sayfasında axe WCAG 2.1 A/AA) | hayır |

Hızlı döngü: `npm run verify:fast` (yalnız "evet" adımları).

Durum (2026-12-08, spec 0004): tip kontrolü, lint, biçim denetimi, mimari sınırlar, birim testleri, entegrasyon testleri, derleme ve uçtan uca testler `npm run verify` içinde gerçek ve çalışıyor; `npm run verify:fast` ilk beşini (ve şerit denetimini) çalıştırır. Entegrasyon adımı çalışan bir Docker ister; yoksa açık bir mesajla durur. CI (spec 0005): her pull request'te ve `main`'de GitHub Actions `npm ci` + `npm run verify` (`.github/workflows/ci.yml`), `main`'e birleştirme için zorunlu; bağımlılık açıkları adımı henüz planlı. Canlı ya da ön izleme ortamının sağlığı `npm run smoke -- <adres>` ile denetlenir (görünürlük kuralı + ardışık 50 istek); internete çıktığı için doğrulama komutunda değildir, kendisi `test/smoke/smoke.test.ts` ile korunur. Uçtan uca yolculuklardan 2. (taslak ve zamanı gelmemiş içerik 404) gerçek; 1. (giriş + yayımlama) P-3/P-6'da, 3. (geçersiz yükleme) P-5'te gelir; eklendikçe bu satır güncellenir. Tasarım (spec 0006): `test/config/tokens.test.ts` `app/theme.css`'i Figma dışa aktarımıyla karşılaştırır; `e2e/tasarim.spec.ts` temel görünümü, yazı tiplerinin kaynağını, bileşen sayfasını (açık/kapalı, renk kutuları) ve axe'yi denetler. Figma ile görsel karşılaştırma elle yapılır ve spec'in planına yazılır (P-2 kararı). Ekip altyapısı (spec 0007): birim projesi `src`, `app`, `test`, `scripts` altındaki her `*.test.ts(x)` dosyasını, entegrasyon projesi `src` ve `test` altındaki her `*.int.test.ts` dosyasını bulur; `test/integration/sema.int.test.ts` veri modeli ile migration'ların uyuştuğunu denetler. Prettier yalnız kodu ve yapılandırma dosyalarını denetler; `docs/`, `specs/` ve Markdown dosyaları hariçtir (`.prettierignore`).

## Layers

- **Birim (Vitest):** saf fonksiyonlar — slug üretimi (INV-3), okuma süresi (BR-4), durum geçiş kuralları ve yayımlama ön koşulları (BR-3), giriş şemaları (zod), TOTP ve yedek kod doğrulama, kaba kuvvet sayacı mantığı. Veritabanı ve ağ yok.
- **Entegrasyon (Vitest + Docker'da gerçek PostgreSQL):** modül fonksiyonları veritabanıyla birlikte — ziyaretçi sorgularının yalnız yayımlanmış ve yayın tarihi gelmiş içeriği döndürmesi (BR-1, BR-2, INV-1, INV-2, INV-5), slug benzersizliği ve yönlendirme (INV-3, BR-5), kategori/etiket silme (BR-6), medya kullanım sayısı (BR-7), oturum açma/kapama, sıfırlama jetonunun süresi ve tek kullanımlığı (BR-10), kilit. Veritabanı taklit edilmez.
- **Uçtan uca (Playwright):** yalnız alt katmanların kanıtlayamadığı üç yolculuk, toplam süre bütçesi 3 dakika:
  1. Giriş + iki adımlı doğrulama → taslak oluştur → yayımla → ziyaretçi sayfasında gör (SA-1, BR-9, BR-1).
  2. Bir taslağın ve henüz zamanı gelmemiş zamanlanmış içeriğin adresine doğrudan gitmek 404 verir; site haritasında görünmez (SA-2, INV-5).
  3. Geçersiz türde ve 5 MB'ı aşan dosya yüklemesi reddedilir, hata kartı görünür (SA-3, BR-8).

## What must be tested

- Her iş kuralı BR-1…BR-12 ve her değişmez INV-1…INV-5 en az bir testle; BR-12'deki onay adımı bileşen ya da uçtan uca düzeyinde, kalıcı silme entegrasyon düzeyinde.
- FD-1…FD-4 dependency-cruiser kurallarıyla; her kural için kurala aykırı bir örneğin kırmızı verdiği bir kez gösterilir (B-13).
- Hassas alanlardaki (SA-1, SA-2, SA-3) her kabul ölçütü, ilgili kod geçici bir kopyada bilerek bozularak bir kez kanıtlanır ([process.md](process.md), Sensitive areas).
- Her ekranın spec'te listelenen hâlleri (yükleniyor, boş, hata, başarılı) için en az bir kabul ölçütü.

## Determinism

- Saat: kod "şimdi"yi dışarıdan verilen bir saat sağlayıcısından alır; testlerde sabit bir an verilir (zamanlanmış yayın böyle test edilir).
- Yerel ayar ve saat dilimi: test sürecinde `TZ=UTC`; tarih biçimlendirme testleri `tr-TR` ve `Europe/Istanbul`'u açıkça verir.
- Rastgelelik: jeton ve kimlik üreten kod rastgele kaynağı dışarıdan alabilir; testler sabit tohum kullanır ya da yalnız biçimi doğrular.
- Veri: her entegrasyon testi temiz bir şemayla başlar (test dosyası başına tabloların boşaltılması); testler birbirinin verisine güvenmez.
- Dış servisler: testlerde dosya deposu yerel geçici klasör, e-posta bellekte bir sahte gönderici; testler internete çıkmaz.

## Evidence

- Proof for an acceptance criterion is a pointer: the test name and the command that runs it.
- Saved logs, screenshots and coverage dumps are not committed; a run can be repeated instead.
- Nothing is copied or cloned into the working tree to prove something.
- A run of the verification command leaves no process or server running and no data that the next run would see.

## Şerit A — Baki

- Girişin iki adımı (spec 0110): entegrasyon testleri kodu `otplib`'in `generate`'iyle, komut testleri ekranda görünen anahtardan üretir. Aynı 30 saniyelik kod ikinci kez geçmediği için art arda giriş yapan test yedek kod ya da ileri bir an kullanır. Ana anahtar her testte rastgele üretilir; CI'a değer gerekmez.
- Oturum isteyen uçtan uca test (spec 0102): Playwright'ın `addCookies`'i `__Host-` çerezini yazamaz; `e2e/giris.spec.ts` çerezi `localhost`'un başka portundaki küçük bir sunucudan yazdırır. Giriş ekranı gelince testler `girisYap`'ı kullanır (B-39).
- Playwright, Chromium'u geri/ileri önbelleği (bfcache) kapalı açar; "geri tuşu paneli göstermez" testi o yolu ölçmez. İnceleyici Edge'de elle denedi, panel geri gelmedi (spec 0102 review I-2). Oturum ya da çıkış değişirse elle yeniden denenir.
- Yeni testler kodun yanında durur (`src/**`, `app/**`); ortak yapılandırma değişmez.

## Şerit B — Buğra

- Yeni testler kodun yanında durur (`src/**`, `app/**`); ortak yapılandırma değişmez.
- **Medya çekirdeği (spec 0200):** `src/modules/media/pipeline.test.ts` (5 MiB sınırında erken duran akış, ilk bayttan tür tespiti, PNG/JPG/WEBP yeniden kodlama ve gerçek EXIF silinmesi, 8192 px / 40 MP sınırı, SVG XSS/XXE/`foreignObject`/boyut vektörleri), `src/modules/media/storage.test.ts` (geçici klasörde yerel depo + `../` reddi, sahte S3 istemcisiyle R2 + aynı alan adı reddi), `src/modules/media/media.test.ts` (geçersiz UUID kısa devresi ve iç hata sızdırmama) ve `src/modules/media/media.int.test.ts` (Testcontainers PostgreSQL + geçici yerel depoyla yükleme, zaman sıralı kullanım sayılı listeleme, `K-7` tekilleştirme/çıkarma/`icerikSilindi`, kullanımda olan/olmayan medyanın kalıcı silinmesi ve kayıt hatasında yetim dosya geri silinmesi). 3. uçtan uca tarayıcı yolculuğu ("geçersiz yükleme ve hata kartı") HTTP uç noktaları ve ekranlarla birlikte B-49'da (`e2e/medya.spec.ts`) gelir.
