# Architecture

## Stack and versions

Sürümler 2026-12-08'de npm kayıt deposundan (`npm view`), Node.js sürüm takviminden (nodejs/Release `schedule.json`) ve postgresql.org/versions.json'dan kontrol edildi. Kararın gerekçesi: [0001](decisions/0001-teknoloji-yigini.md).

| Part | Choice | Version | Why |
|---|---|---|---|
| Çalışma ortamı | Node.js LTS | 26.14.0 (yerel ve CI, `.nvmrc`); `engines` `>=26.13.1 <27` (Vercel 26.x, 2026-12-08'de 26.13.1; spec 0005, A-1) | En uzun destek: aktif LTS 2027-10'a, güvenlik 2029-04'e kadar; 22'nin desteği 2027-04-30'da bitiyor |
| Paket yöneticisi | npm (Node ile gelir), `.npmrc` içinde `save-exact=true`, `package-lock.json` | Node 26 ile gelen | Ek kurulum yok; sürümler tam sabit |
| Dil | TypeScript, strict | 5.9.3 | Next.js 16.5.1 şablonu `^5` istiyor; 7.0.2'nin Next 16.5 ile uyumu doğrulanmadı (spec 0001); Prisma en az 5.4 istiyor |
| Framework | Next.js (App Router) + React | 16.5.1 / 19.3.1 | Ziyaretçi sayfaları, panel ve sunucu tek projede |
| Arayüz | Tailwind CSS | 4.3.5 | Figma değişkenleri CSS değişkenlerine birebir aktarılır: tek tanım yeri `app/theme.css` (`@theme static`; Tailwind'in varsayılan renk, yazı boyutu ve köşe değerleri kapalı), Figma dışa aktarımı `design/figma-tokens.json` (spec 0006) |
| Yazı tipleri | Inter, JetBrains Mono (`next/font/google`, `latin` + `latin-ext`) | Next.js ile gelen | Derlemede indirilip siteden sunulur, ziyaretçi Google'a istek göndermez; lisans SIL OFL 1.1 (spec 0006) |
| Veritabanı | PostgreSQL | 18.7 (yerelde Docker `postgres:18.7`; canlıda Neon, PostgreSQL 18) | Olgun sürüm, `uuidv7()` yerleşik; 19.0 henüz ilk ara sürüm |
| Veri erişimi | Prisma (`prisma-client` üreteci) + `@prisma/adapter-pg` + `pg` | 7.10.1 / 7.10.1 / 8.23.1 | Şema modül başına bir dosyada (`prisma/schema/`), migration'lar otomatik; npm'deki "latest" etiketi 8.0 RC'yi gösteriyor, kullanılmıyor. Prisma 7: bağlantı `prisma.config.ts`'te (`.env.local` `dotenv` ile yüklenir), sürücü bağdaştırıcısı zorunlu, istemci `src/modules/db/generated/`'a üretilir (git dışı, `postinstall`). `effect` alt bağımlılığı 3.22.6'ya override edildi ([B-23](../specs/backlog.md)). Canlıda uygulama Neon'un havuzlu adresine (`DATABASE_URL`) aynı `@prisma/adapter-pg` ile bağlanır; ardışık 50 istekte hata yok (spec 0005, A-7). Prisma CLI (migration) yalnız gerçek Vercel derlemesinde (`VERCEL` süreç ortamında, `.env.local`'den değil) `DATABASE_URL_UNPOOLED`'ı kullanır; yerelde ve CI'da her zaman `DATABASE_URL` (`prisma/database-url.ts`, review M-1 ve L-2) |
| Doğrulama | zod | 4.6.7 | Her sınırda girdi şeması |
| Şifre özeti | argon2 (argon2id) | 0.45.3 | [0003](decisions/0003-kimlik-ve-oturum.md) |
| İki adımlı doğrulama | otplib (TOTP) | 13.6.0 | [0003](decisions/0003-kimlik-ve-oturum.md) |
| Görsel işleme | sharp | 0.35.6 | Yeniden kodlama, WebP, metadata silme |
| Dosya deposu | Cloudflare R2 (S3 API, `@aws-sdk/client-s3`) | 3.1186.0 | Çıkış ücreti yok; yerelde ve testte disk |
| E-posta | Resend | API | Şifre sıfırlama e-postaları |
| Test | Vitest / Testcontainers (`@testcontainers/postgresql`) / Playwright / `@axe-core/playwright` | 5.1.2 / 12.2.2 / 1.65.2 / 4.14.1 | [testing.md](testing.md); entegrasyon testleri geçici PostgreSQL'i kendisi başlatıp kaldırır; axe yalnız testlerde, MPL-2.0 istisnası [security.md](security.md) |
| Sunucu sınırı | `server-only` | 0.0.1 | Sunucu modüllerinin istemciye girmesini derlemede engeller; security.md bakım kuralına onaylı istisna (son sürüm 2022, paket bilerek tek satır; spec 0003) |
| Yerel veritabanı | Docker Compose (`docker-compose.yml`), değerler `.env.local`'dan | — | `npm run db:up` / `db:down` / `db:migrate` / `db:seed` |
| Denetim | ESLint + `eslint-config-next` + `eslint-config-prettier`, Prettier, dependency-cruiser | ESLint 10.16.0, eslint-config-next 16.5.1, eslint-config-prettier 10.1.9, Prettier 3.10.2; dependency-cruiser 18.9.0 (MIT) | Kurallar araçla denetlenir |

Listede sürümü verilenler 2026-12-08 tarihli güncel sürümlerdir; kurulumda bu sürümlere sabitlenir. Yeni bir paket [security.md](security.md) (Dependencies) kuralıyla eklenir.

## What this machine needs

- Node.js 26+ — `node -e "process.exit(+process.versions.node.split('.')[0] < 26 ? 1 : 0)"` (2026-12-08: yok, v22.23.3 kurulu; geliştirici Node 26'yı kuracak)
- Çalışan Docker — `docker info` (2026-12-08: kurulu ama çalışmıyor; geliştirme sırasında Docker Desktop açık tutulacak)
- Docker Compose — `docker compose version` (2026-12-08: v5.5.1 var)
- Git — `git --version` (2026-12-08: 2.53.0 var)
- Playwright için Chromium — `npx playwright install chromium` ile kurulur; kontrol: `node -e "import('@playwright/test').then(m=>process.exit(require('fs').existsSync(m.chromium.executablePath())?0:1))"` (2026-12-08: kuruldu, spec 0003)

## Overview

rootandadmin tek bir Next.js uygulamasıdır: ziyaretçi sayfaları (`app/(site)`), yönetim paneli (`app/(admin)`, adres `/yonetim`) ve sunucu tarafı aynı projede çalışır. İş mantığı `src/modules/` altındaki altı modüldedir; her modülün tek bir sorumluluğu ve kendi verisi vardır, dışarıya yalnız `index.ts` üzerinden açılır. Modüler monolit, iki kişilik ekip ve küçük yük için tek yayına alma ve tek veritabanıyla en basit yoldur ([0002](decisions/0002-moduler-monolit.md)). Zamanlanmış yayın ayrı bir zamanlayıcıyla değil, ziyaretçi sorgusunun "yayın tarihi gelmiş" koşuluyla ve en fazla 5 dakikalık önbellek yenilemesiyle sağlanır (BR-2).

Paylaşılan arayüz parçaları `src/ui/<alan>/` altındadır ve yalnız `index.ts`'ten alınır; ilk dolan alan `src/ui/etkilesim` (spec 0100). Panelin çerçevesi (kenar çubuğu, üst çubuk, çekmece) `src/ui/panel`'dedir (spec 0101) ve yalnız `app/(admin)/yonetim/(panel)/layout.tsx` kullanır; tek istisna, onu tam ekran gösteren `panel-ornegi.client.tsx`'i bileşen sayfasının doğrudan almasıdır.

Bileşen sayfası `/gelistirme/bilesenler` (`app/gelistirme/bilesenler/page.tsx`): tasarım temellerini ve P-2'den itibaren bileşenleri gösterir; `next dev`'de ya da `BILESEN_SAYFASI=1` ile açılır (uçtan uca testlerde 3100), Vercel'de iki koşul da yok, sayfa içinden 404 verir (spec 0006).

## Modules

| Module | Responsibility | Owns |
|---|---|---|
| `auth` | Giriş, iki adımlı doğrulama, yedek kodlar, şifre sıfırlama, oturumlar, kaba kuvvet kilidi, yetki kontrolü (`requireSession`) | Kullanıcı giriş bilgileri (e-posta, şifre özeti, şifreli TOTP sırrı, yedek kod özetleri), oturumlar, sıfırlama jetonları, giriş denemeleri |
| `content` | Blog ve Haber oluşturma ve düzenleme, durum geçişleri, yayımlama kuralları (BR-1…BR-5), okuma süresi, slug yönlendirmeleri, ziyaretçiye açık sorgular | İçerikler, içerik–etiket bağları, eski slug yönlendirmeleri |
| `taxonomy` | Kategoriler ve etiketler, kategori silinince içeriği "Kategorisiz" bırakma (BR-6) | Kategoriler, etiketler |
| `media` | Yükleme, tür ve boyut denetimi, yeniden kodlama, SVG temizliği, depolama, kullanım sayısı (BR-7, BR-8) | Medya kayıtları, depodaki dosyalar |
| `authors` | Yazar profilleri | Ünvan, biyografi, uzmanlık alanları, sosyal bağlantılar, profil fotoğrafı bağı |
| `settings` | Site ve yayın ayarları | Ayarlar |
| `db` (altyapı) | Prisma istemcisini oluşturur ve paylaşır (`createPrismaClient`, `getPrisma`); iş kuralı içermez | Hiçbir tablo; tablolar yukarıdaki modüllerindir. Şema `prisma/schema/` (modül başına bir dosya, üreteç ve kaynak `_temel.prisma`; spec 0007), migration'lar `prisma/migrations/` |

## Communication

- Sayfalar, Server Action'lar ve rota işleyicileri modülleri yalnız `src/modules/<modül>/index.ts` üzerinden, doğrudan fonksiyon çağrısıyla kullanır.
- Bir modül başka bir modülün verisine o modülün `index.ts` fonksiyonlarıyla erişir (örn. `content`, kategori adını `taxonomy`'den alır); başka modülün tablosuna doğrudan sorgu yazmaz.
- Olay ya da kuyruk yok; ilk sürümde gerekmiyor ([Out of scope](#out-of-scope)).
- `content` iki ayrı giriş sunar: ziyaretçiye açık, yalnız yayımlanmış içeriği döndüren fonksiyonlar (`content/public`) ve panel fonksiyonları. Ziyaretçi sayfaları yalnız ilkini kullanır (FD-1).
- Görünürlük kuralının tek yeri `content/visibility.ts`'tir; `content/public.ts` onu uygulamanın Prisma istemcisi ve gerçek saatle çağırır ve `server-only` içe aktarır. `server-only` `react-server` koşulu dışında hata verdiği için testler ve `prisma/seed.ts` `public.ts`'i değil `visibility.ts`'i ve `db`'yi kullanır (B-24). `/blog/[slug]` önbelleksizdir (`force-dynamic`); önbellek P-8'de. Ziyaretçi sorguları `content/ziyaretci-sorgulari.ts`'tedir (Şerit B) ve `visibility.ts`'in `gorunurKosulu`'nu `AND` içinde kullanır (spec 0007).
- Şeritlerin birbirinden beklediği fonksiyon ve bileşenler (K-4…K-13) taslak olarak açıktır; imzaları `test/sozlesme/sozlesmeler.test.ts` korur. `requireSession` geçerli oturumu olmayan herkesi `/yonetim/giris`'e yönlendirir (spec 0102); giriş ekranı B-39'da gelene kadar siteden oturum açılamaz. Paylaşılan bileşenler `src/ui/<alan>/`, editör `src/editor/` altındadır ([ekip-plani.md](ekip-plani.md)).

## Forbidden dependencies

Dependency-cruiser kurallarıyla (`.dependency-cruiser.cjs`) ve `scripts/check-client-files.ts` ile `npm run arch` adımında denetlenir; adım hem `verify:fast`'te hem `verify`'da çalışır ([testing.md](testing.md)). Kuralların kendisi `test/architecture/rules.test.ts` içindeki örnek dosyalarla korunur (spec 0004).

- FD-1 — `app/(site)` altındaki dosyalar modüllere yalnız her modülün ziyaretçi girişi `src/modules/<modül>/public.ts` üzerinden erişir; ziyaretçiye açık okumalar oraya konur. Araç okuma/yazma fonksiyonunu ayırt edemediği için kural dosya düzeyindedir (INV-5; spec 0004, A-2).
- FD-2 — Prisma istemcisi (`@prisma/client`), sürücüsü (`@prisma/adapter-pg`, `pg`) ve üretilen istemci (`src/modules/db/generated/`) yalnız `src/modules/db/` içinden içe aktarılır; diğer her yer — öteki modüller, `app/`, `src/lib/`, `prisma/`, `test/`, `e2e/` — veritabanına `src/modules/db` girişi üzerinden erişir (spec 0004, A-4).
- FD-3 — Bir modül başka bir modülün `index.ts` dışındaki dosyalarını içe aktarmaz.
- FD-4 — `"use client"` ile başlayan her dosya `*.client.ts` / `*.client.tsx` adını taşır ve `src/modules/` altından hiçbir şey içe aktarmaz (ad kuralını `scripts/check-client-files.ts` denetler; spec 0004, A-3). Uygulamanın kullandığı sunucu girişleri (bugün `src/modules/content/public.ts`) ayrıca `server-only` içe aktarır; testlerin ve araçların (`prisma/seed.ts`) da kullandığı iç dosyalar (`visibility.ts`, `seed.ts`, `db/index.ts`) aktarmaz, çünkü `server-only` `react-server` koşulu dışında hata verir (B-24, spec 0003).

## Operations

Kararın gerekçesi: [0004](decisions/0004-barindirma.md).

**Ortamlar**
- Geliştirme: geliştiricinin makinesi; PostgreSQL Docker'da, dosya deposu yerel disk, e-postalar konsola yazılır.
- Ön izleme: her pull request için bir Vercel Preview ortamı; canlıdan kopyalanan ayrı bir Neon dalı (`preview/<git dalı>`) kullanır, canlı veriye dokunmaz. Ön izleme adresleri Vercel girişi ister (Deployment Protection açık kalır: ön izleme dalı canlının kopyasıdır, ileride gerçek taslakları da taşır — SA-2).
- Canlı: Vercel Hobby (proje `rootandadminv1`, bölge Frankfurt `fra1`, `vercel.json`) + Neon Free (proje `rootandadmin`, `aws-eu-central-1`, PostgreSQL 18, canlı dal `production`) + Cloudflare R2 + Resend (R2 ve Resend P-5/P-9'da). Adres: https://rootandadminv1.vercel.app (alan adı P-9).

**Gizli anahtarlar**
- Yerelde `.env.local` (git'e girmez); değersiz `.env.example` depoda.
- Vercel'de ortam başına ortam değişkenleri. `DATABASE_URL` (havuzlu) ve `DATABASE_URL_UNPOOLED` (havuzsuz) Neon entegrasyonunca yazılır: Production ve Development'a kalıcı, ön izlemeye her dağıtımda kendi dalının adresi. Bunların dışında elle girilen tek değişken `TWO_FACTOR_KEY`'dir ve **yalnız Production** ortamına eklenir: ön izleme, canlı veritabanının kopyasıyla birleşmemiş dal kodunu çalıştırır, anahtar oraya konursa telefon anahtarları açılabilir. Bu yüzden ön izlemede giriş yapılamaz (spec 0110 review L-4).
- Ön izleme denetimi için Vercel "Protection Bypass for Automation" anahtarı; yalnız geliştiricinin terminalinde `VERCEL_AUTOMATION_BYPASS_SECRET` olarak kullanılır, depoya ve CI'a girmez.
- GitHub Actions'ta yedek işi için repository secrets (P-9). CI (`.github/workflows/ci.yml`) hiçbir secret kullanmaz; testlerin veritabanı makinede açılıp silinir.
- Depo herkese açık olduğu için hiçbir anahtar, örnek veri ya da günlük çıktısı depoya girmez ([security.md](security.md)).

**Yayına alma ve geri dönüş**
- Her pull request'te ve `main`'e birleştirmede GitHub Actions `npm ci` + `npm run verify` çalıştırır (iş `verify`, 20 dk sınır, aynı PR'ın eski çalışması iptal). `main` korunur: doğrudan push yok, `verify` zorunlu denetim, kural yöneticileri de bağlar; birleşen dal otomatik silinir (Neon ön izleme dalı da silinir; Free planda proje başına 10 dal).
- `main` dalına birleştirme Vercel'de canlıya alır; geri dönüş Vercel "Instant Rollback" ile bir önceki dağıtıma geçmektir.
- Vercel `npm run vercel-build` (`prisma migrate deploy && next build`) çalıştırır; yerel `build` migration uygulamaz. Migration'lar `prisma migrate deploy` ile canlı ve ön izleme derlemesinde uygulanır; uygulanamazsa derleme başarısız olur ve önceki dağıtım yayında kalır (spec 0005, AC-7) ve yalnız ekleme yönündedir (önce ekle, kodu taşı, sonra kaldır). Böylece uygulamayı geri almak veritabanını geri almayı gerektirmez; bozucu bir migration gerekirse kendi spec'inde geri dönüş adımıyla planlanır.

**Canlı ortamı sıfırdan kurmak** (spec 0005; G = geliştirici, A = ajan)
1. G — Neon'da proje (Frankfurt, PostgreSQL 18); Vercel'de depoyu içe aktar (Hobby, ayarlar varsayılan, Build Command boş).
2. G — Neon konsolu → Integrations → Vercel → "Link Existing Neon Account": yalnız bu Vercel projesi, canlı dal `production`, "Automatically delete obsolete Neon branches" açık. Sonra ön izlemeleri yeniden dağıt (bağlantıdan önceki dağıtım "Connection url is empty" ile durur).
3. G — Örnek veri bir kez, kendi PowerShell'inde: `$env:DATABASE_URL = Read-Host "…"`, `npm run db:seed`, `Remove-Item Env:DATABASE_URL` (adres komut geçmişine ve sohbete girmez). Şemayı `vercel-build` uygular.
4. G (ya da onayıyla A, `gh api`) — `main` koruması ve "Automatically delete head branches".
5. A — `npm run smoke -- <canlı adres>`; ön izlemede G aynı komutu otomasyon anahtarıyla çalıştırır.

**Yazar hesapları** (spec 0102; geliştirici, kendi terminalinde)
- `npx tsx scripts/hesap-olustur.ts` hesap açar; `npx tsx scripts/hesap-olustur.ts sifre-yenile` şifre yeniler ve o hesabın bütün oturumlarını kapatır; `npx tsx scripts/hesap-olustur.ts kurtar` telefonunu ve yedek kodlarını kaybeden yazarın kurulumunu yeniler. Hesap açma ve `kurtar`, telefondaki doğrulama uygulamasını kurdurur ve sonda 10 yedek kodu bir kez gösterir (spec 0110). Şifre sorulur, ekranda görünmez, parametreyle verilmez. Komut önce yazacağı yeri ("yerel" ya da "uzak" ve veritabanının adı) gösterir ve onay ister.
- Yerelde `.env.local`'deki veritabanına yazar. Canlı için adres, örnek veri adımındaki gibi `Read-Host` ile geçici verilir; `TWO_FACTOR_KEY` de aynı biçimde verilir ve Vercel'dekiyle aynı olmalıdır; veritabanı uzaksa komut anahtarı yalnız terminalden kabul eder, `.env.local`'deki yerel anahtarı kullanmaz.
- Ana anahtar: `npx tsx scripts/hesap-olustur.ts anahtar-uret` bir anahtar gösterir, hiçbir yere yazmaz. Yerelde `.env.local`'e, canlı için ayrı bir tanesi Vercel'in yalnız Production ortam değişkenlerine ve Abdulbaki Imsal'ın şifre yöneticisine konur. Değiştirilirse bütün hesaplar `kurtar` ile yeniden kurulana kadar giriş yapılamaz.

**Günlük ve izleme**
- Sunucu günlükleri JSON satırları olarak standart çıktıya yazılır ve Vercel'in çalışma zamanı günlüklerinde görünür. Şifre, jeton, kod ve oturum çerezi hiçbir zaman günlüğe yazılmaz.
- Erişilebilirlik (uptime) izleme servisi P-9'da seçilir ([B-16](../specs/backlog.md)).

**Yedek, geri yükleme, saklama ve silme**
- Neon ücretsiz planında anlık geri dönüş geçmişi 6 saattir. Ek olarak her gece GitHub Actions `pg_dump` alır, şifreler ve ayrı, gizli bir R2 kovasına koyar; yaşam döngüsü kuralıyla 30 gün saklanır.
- Gerçek veri girmeden önce bir yedekten boş bir veritabanına geri yükleme bir kez denenir (P-9).
- İçerik, kategori, etiket ve medya silme kalıcıdır (BR-12); silinen medyanın dosyası R2'den de silinir. 90 günü geçen oturum kayıtları (IP ve tarayıcı bilgisi) bir sonraki başarılı girişte silinir.

**Yük ve performans hedefleri**
- Beklenen yük küçük: iki yazar, günde birkaç bin ziyaret varsayımı (ölçülmüş bir sayı değil).
- Hedef: önbellekteki ziyaretçi sayfalarında Türkiye'den ilk yanıt süresi p95 < 500 ms; mobilde Lighthouse performans ≥ 90, erişilebilirlik ≥ 95 ([product.md](product.md), Success). Bunlar hedeftir, garanti değildir; P-9'da ölçülür.

**Dış servislerin sınırları ve maliyeti** (2026-12-08'de kontrol edildi)
- Vercel Hobby: yalnız kişisel ve ticari olmayan kullanım; ayda 1M fonksiyon çağrısı ve 100 GB hızlı veri aktarımı; gizli depolarda ortak çalışmayı desteklemiyor — bu yüzden depo herkese açık. Kaynak: vercel.com/legal/terms, vercel.com/docs/plans/hobby, vercel.com/docs/deployments/troubleshoot-project-collaboration. Ticari kullanım başlarsa Pro gerekir ([B-17](../specs/backlog.md)).
- Neon Free: proje başına 1 GB depolama, ayda 100 CU-saat, 5 dakika boşta kalınca uyku, 6 saat geri dönüş geçmişi, ayda 5 GB çıkış. Sınır aşılınca veri silinmez, işlem durur. Kaynak: neon.com/faqs/free-plan-limits-and-quotas.
- Cloudflare R2: ayda 10 GB depolama, 1M A sınıfı ve 10M B sınıfı işlem ücretsiz; çıkış ücretsiz. Kaynak: developers.cloudflare.com/r2/pricing.
- Resend Free: ayda 3.000, günde 100 e-posta. Kaynak: resend.com/pricing.
- İlk sürüm için beklenen aylık maliyet: 0 (alan adı hariç), sınırlar aşılmadıkça.

## Out of scope

- Site ve paneli ayrı uygulamalara bölmek — panel için ayrı bir saldırı yüzeyi gerekirse ya da ekip büyürse yeniden açılır.
- Zamanlanmış iş ya da kuyruk altyapısı — zamanlanmış yayın dışında arka plan işi (ör. toplu e-posta) gerekirse açılır.
- Arama altyapısı — arama 2. sürümde ([B-18](../specs/backlog.md)); o zaman PostgreSQL tam metin araması ile başlanması önerilir.
- Ayrı test (staging) ortamı — Preview ortamları yetmezse açılır.

## Şerit notları

Her şerit kendi paketinin mimari notunu yalnız kendi başlığının altına yazar; böylece iki dal aynı satırları değiştirmez.

### Şerit A — Baki

- Henüz not yok.

### Şerit B — Buğra

- **Medya çekirdeği (`src/modules/media/`, `prisma/schema/media.prisma`, spec 0200):** Ekransız ve HTTP rotasız çekirdek katmandır (`app/api/medya/**` ve arayüz B-49'da açılır). Veri modeli `media_assets` ve `media_usages` tablolarından oluşur; `content_id` başka şeridin tablosuna yabancı anahtar kurmadan düz UUID olarak tutulur (`K-1`). Yükleme hattı sırasıyla `5 MiB` sınırında akışı erken durduran okuyucudan (`read-stream.ts`), uzantı ve `Content-Type` bilgisini yoksayıp ilk baytlardan PNG/JPG/WEBP/SVG belirleyen tespitçiden (`sniff-type.ts`), raster görselleri `sharp` ile `1..8192 px` ve `<= 40 MP` sınırlarında üst verisiz yeniden kodlayan işleyiciden (`process-raster.ts`) veya üçüncü parti DOM bağımlılığı olmadan katı durum makineli XML ayrıştırıcısıyla yalnız durağan çizim öğelerini sıfırdan üreten SVG temizleyicisinden (`sanitize-svg.ts`) geçer. Depo katmanı (`storage.ts`) rastgele anahtar ve doğrulanan türden türetilmiş uzantı üretir; yerelde kök dışına çıkışı engelleyen disk bağdaştırıcısını, canlıda ayrı `https:` medya alan adını zorunlu tutan Cloudflare R2 (`@aws-sdk/client-s3`) bağdaştırıcısını çalıştırır. `K-7` sözleşmesi (`medyaGetir`, `kullanimlariGuncelle`, `icerikSilindi`) imzaları değişmeden gerçek servise (`service.ts`) bağlanmıştır.
