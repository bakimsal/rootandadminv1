# Ekip planı — Baki ve Buğra

Kalan işin (P-2'nin kalanı … P-9) iki kişiye eşit bölünmüş, birbirini en az bekleyen ve **kod dosyalarında çakışmayan** planı. Gerekçe: [decisions/0005](decisions/0005-iki-kisilik-calisma.md). Başlangıç rehberi: [devir.md](devir.md). Aşama kapsamları ve çıkış ölçütleri değişmedi: [roadmap.md](roadmap.md). Paket durumu: [backlog](../specs/backlog.md).

Tarih: 2026-12-20. Süreler tahmindir (bir "gün" = bir kişinin Claude ile odaklı bir iş günü, kapılar dahil); her aşama sonunda gözden geçirilir.

---

## 1. Temel fikir: iki şerit, sıfır ortak dosya

Çakışma iki kişinin **aynı dosyayı** değiştirmesinden doğar. Bu yüzden:

1. Her dosya ve klasörün **tek sahibi** var: Şerit A (**Baki**) ya da Şerit B (**Buğra**). Sahibi olmayan kişi o dosyaya dokunmaz; ihtiyaç duyarsa sahibine iş açar.
2. Şeritlerin birbirine ihtiyaç duyduğu her yer önceden yazılmış bir **sözleşmedir** (K-1…K-14): fonksiyon adı, tipi ve dosyası bellidir. Sahibi sözleşmeyi kırmadan içini doldurur; diğeri yalnız sözleşmeyi çağırır.
3. Herkesin dokunması gereken yapılandırma dosyaları **T-0'da bir kez** ayarlanır, sonra **dondurulur** (bölüm 4). Değişiklik gerekirse ikinizin onayıyla ayrı, küçük bir "ortak" PR.
4. CI, PR'ın değiştirdiği dosyaların PR sahibinin şeridinde olduğunu **otomatik denetler** (T-0'da eklenen `npm run lanes`). Şerit dışı bir dosya `verify`'ı kırmızıya çevirir.

Böylece iki PR aynı anda açık olsa bile kod dosyası çakışmaz. Belgelerde (docs/) kalan küçük çakışma riski bölüm 4.3'teki kuralla kapanır.

## 2. Kim ne yapıyor

### Şerit A — Baki: "Erişim, panel çatısı ve içerik yazımı"

Modüller: `auth`, `taxonomy`, `content` (panel tarafı), `settings`.

### Şerit B — Buğra: "Medya, site ve okuma deneyimi"

Modüller: `media`, `authors`, `content/public.ts` (ziyaretçi sorguları), editör (`src/editor`), önbellek.

### İş paketleri

Spec numaraları **önceden ayrıldı** ve hiç çakışmaz: T-0 → `0007`; Şerit A → `0100`'den; Şerit B → `0200`'den. Dal adı: `feature/<numara>-<kısa-ad>`.

| Paket | Spec | Şerit | Aşama | İş | Hassas | Gün |
|---|---|---|---|---|---|---|
| **B-37** | 0007 | A (tek başına) | ortak | **T-0: sözleşme altyapısı** (bölüm 5) | — | 1 |
| B-31 | 0100 | A | P-2 | Etkileşim bileşenleri: Düğme (birincil, ikincil, ikon; bütün durumlar), Form alanı, Etiket/filtre, Simge, Logo; `text/muted` → `#848a98` (B-35); ham renk açıkları (B-36) | — | 3 |
| B-33 | 0101 | A | P-2 | Panel yerleşimi: kenar çubuğu, üst çubuk, mobil menü (`app/(admin)/yonetim/(panel)/layout.tsx`) | — | 2 |
| B-38 | 0102 | A | P-3 | Erişim çekirdeği: kullanıcı, şifre (argon2id), oturum, `requireSession`, kaba kuvvet kilidi, hesap oluşturma ve şifre yenileme betiği, "Çıkış Yap" | SA-1 | 2 |
| B-105 | 0110 | A | P-3 | İki adımlı doğrulama (TOTP + yedek kodlar), telefon kurulumu ve kurtarma komutu; B-38'den ayrıldı, B-39'dan önce | SA-1 | 1 |
| B-108 | 0111 | A | P-3 | Şifre sıfırlama bağlantısı ve e-posta (gerçek gönderim alan adıyla, P-9); B-105'ten ayrıldı, B-39'dan önce | SA-1 | 1 |
| B-39 | 0103 | A | P-3 | Giriş ekranları: giriş, giriş hatası, 2FA, yedek kod, şifremi unuttum, bağlantı gönderildi, yeni şifre (masaüstü + mobil); e2e giriş yardımcısı | SA-1 | 3 |
| B-40 | 0104 | A | P-4 | Kategoriler ve etiketler: modül, ekranlar, BR-6, silme onayı | — | 3 |
| B-41 | 0105 | A | P-6 | İçerik modeli genişlemesi (özet, kategori, etiketler, kapak, gövde JSON, yazar, haber alanları) + Blog/Haber listeleri | SA-2 | 3 |
| B-42 | 0106 | A | P-6 | Yeni/düzenle formları, durum geçişleri (taslak–zamanlanmış–yayında), BR-3, kaydetmeden ayrılma uyarısı, silme onayı | SA-2 | 4 |
| B-43 | 0107 | A | P-6 | Slug yönlendirmesi (BR-5), okuma süresi (BR-4), önem seviyesi ve CVE | SA-2 | 2 |
| B-44 | 0108 | A | P-7 | Ayarlar: site bilgileri, yayın tercihleri, hesap güvenliği, oturumlar | SA-1 (oturumlar) | 3 |
| B-45 | 0109 | A | P-9 | Gece yedeği + geri yükleme denemesi, güvenlik başlıkları, yazar hesaplarının canlıda açılması, B-29 | — | 2 |
| | | | | **Şerit A toplam** (T-0 hariç) | | **29** |
| B-46 | 0200 | B | P-5 | Medya çekirdeği: yükleme hattı (tür ilk baytlardan, 5 MB, sharp ile yeniden kodlama, SVG temizliği), yerel ve R2 depo bağdaştırıcısı, kullanım sayısı (BR-7, BR-8) — **ekransız**, yalnız modül ve testler | SA-3 | 4 |
| B-34 | 0201 | B | P-2 | Site üst ve alt bilgisi, gezinme bağlantısı (masaüstü + mobil menü durumları) | — | 2 |
| B-32 | 0202 | B | P-2 | Yönetim bileşenleri: İçerik durumu, Bildirim, Anahtar | — | 2 |
| B-47 | 0203 | B | P-8 | Ziyaretçi sayfaları 1: Ana Sayfa, Bloglar listesi, Blog detay (bugünkü `Post` modeli ve örnek veriyle) | SA-2 | 3 |
| B-48 | 0204 | B | P-8 | Ziyaretçi sayfaları 2: Haberler, Haber detay, Hakkımızda, Türkçe 404/500 (B-27), yükleniyor ve sonuç yok hâlleri | SA-2 | 3 |
| B-49 | 0205 | B | P-5 | Medya ekranları: kütüphane, dosya ayrıntıları, alternatif metin, silme onayı, yükleme hataları; `MedyaSecici` bileşeni | SA-3 | 3 |
| B-50 | 0206 | B | P-6 | Editör: kütüphane kararı (B-15), `IcerikEditoru`, `IcerikGosterimi`, kod blokları | SA-2 (gösterimde XSS) | 4 |
| B-51 | 0207 | B | P-7 | Yazarlar: profiller, herkese açık kart önizlemesi | — | 2 |
| B-52 | 0208 | B | P-7 | Gösterge Paneli: sayılar, son içerikler, sıradaki yayın | — | 2 |
| B-53 | 0209 | B | P-8 | Ziyaretçi sayfalarını tam içerik modeline bağlama (kategori, etiket, kapak, gövde), site haritası, meta etiketleri, güvenli önbellek ve yayımlamada yenileme (BR-2) | SA-2 | 3 |
| B-54 | 0210 | B | P-9 | Uptime izleme (B-16), alan adı + medya alan adı, Lighthouse ölçümü | — | 1 |
| | | | | **Şerit B toplam** | | **29** |

Paketlerin kapsamı roadmap'teki aşama kapsamlarının bölünmüş hâlidir; hiçbir aşama kapsamı eklenmedi ya da çıkarılmadı. P-9'un "iki yazar ilk içeriklerini yardımsız yayımlar" ölçütü ikinizin ortak son işidir.

## 3. Takvim ve bekleme noktaları

Hedef: **yaklaşık 6 hafta** (29 iş günü + inceleme bekleme payı). Her satır bir hafta; okun sağı o haftanın sonunda bitmiş olması gerekeni gösterir.

| Hafta | Baki (A) | Buğra (B) |
|---|---|---|
| 1 | T-0 (gün 1) → B-31 → B-33 başı | Kurulum (gün 1) → B-46 medya çekirdeği |
| 2 | B-33 → B-38 erişim çekirdeği | B-34 site üst/alt bilgi → B-32 yönetim bileşenleri |
| 3 | B-38 → B-105 iki adımlı doğrulama → B-108 şifre sıfırlama → B-39 giriş ekranları | B-47 ziyaretçi sayfaları 1 → B-48 başı |
| 4 | B-40 kategoriler/etiketler → B-41 içerik modeli | B-48 → B-49 medya ekranları |
| 5 | B-41 → B-42 formlar ve durum geçişleri | B-50 editör → B-51 yazarlar |
| 6 | B-43 → B-44 ayarlar → B-45 yedek/başlıklar | B-52 gösterge paneli → B-53 gerçek veri/site haritası/önbellek → B-54 |
| son gün | **Birlikte:** P-9 çıkış ölçütleri, ilk içerikleri yayımlama | |

**Bekleme noktaları (S-n)** — bir şeridin diğerini beklediği yerler. Her biri planda bilerek sona yakın konuldu; beklerken yapılacak iş yazılı.

| # | Kim bekler | Neyi | Ne zaman gerekir | Beklerken |
|---|---|---|---|---|
| S-1 | Buğra (B-34, B-32) | B-31'in `src/ui/etkilesim` bileşenleri (Düğme, Simge, Logo) | Hafta 2 başı | B-46 sürüyor; B-31 hafta 1'de biter |
| S-2 | Buğra (B-49, B-51, B-52) | B-33 panel yerleşimi + B-38 `requireSession` | Hafta 4 | B-47/B-48 ziyaretçi sayfaları |
| S-3 | Baki (B-42) | B-46'nın `media` sözleşmesi (K-7) ve B-49'un `MedyaSecici`'si | Hafta 5 | Formun kapak alanı sözleşmenin T-0 taslağıyla yazılır, bileşen gelince değişmeden çalışır |
| S-4 | Baki (B-42) | B-50 editör (K-5) | Hafta 5 | T-0 taslak editörü (düz metin) aynı arayüzle çalışır; gerçek editör gelince Baki'nin kodu değişmez |
| S-5 | Buğra (B-53, B-52) | B-41 içerik modeli + B-40 `taxonomy/public` | Hafta 6 | B-51 yazarlar |
| S-6 | Baki (B-42, B-43) | B-53'ün önbellek yenileme fonksiyonu (K-6) | — | T-0'da boş fonksiyon olarak var; Baki baştan çağırır, Buğra içini doldurur |

**Beklenen ortak PR'lar** (dondurulmuş bir dosya gerektiği için; `chore/ortak-…`, ikinizin onayı, paketten bir gün önce açılır): B-39 — `playwright.config.ts` ve `test/e2e/run.ts` (giriş testlerinin ayarları, gerekirse); B-49 — `next.config.ts` (medya adresleri); B-45 — `next.config.ts` (güvenlik başlıkları); B-43 ve B-52'den önce — eksik sözleşmeler (B-102); B-53'ten önce — FD-1'in genişlemesi (B-101).

Bir bekleme noktası kayarsa: bekleyen kişi sıradaki bağımsız paketine geçer (her şeritte en az bir bağımsız paket sırada durur); sıra değişikliği bu tabloya yazılır.

## 4. Dosya sahipliği

### 4.1 Şerit A — yalnız Baki değiştirir

```
src/modules/auth/**
src/modules/taxonomy/**
src/modules/settings/**
src/modules/content/**            (public.ts HARİÇ — o Şerit B'nin)
src/ui/etkilesim/**               Düğme, FormAlani, Etiket, Simge, Logo
src/ui/panel/**                   panel yerleşimi
app/(admin)/yonetim/(panel)/{layout,error,loading,not-found}.tsx
app/(admin)/yonetim/(panel)/{bloglar,haberler,kategoriler,ayarlar}/**
app/(admin)/yonetim/(giris)/**    giriş ve şifre ekranları (panel yerleşiminin dışında)
app/api/auth/**
app/theme.css, design/figma-tokens.json   (tasarım değerleri; B-31 ve sonrası)
prisma/schema/auth.prisma, taxonomy.prisma, content.prisma, settings.prisma
scripts/hesap-olustur.ts
e2e/giris.spec.ts, e2e/icerik-paneli.spec.ts, e2e/kategoriler.spec.ts, e2e/ayarlar.spec.ts
e2e/yardimci/giris.ts             giriş yardımcısı (B-39 teslim eder)
app/gelistirme/bilesenler/bolumler/{temeller,etkilesim,panel}.tsx
specs/{active,done,plans}/01??-*  (0007 ortaktır)
```

### 4.2 Şerit B — yalnız Buğra değiştirir

```
src/modules/media/**
src/modules/authors/**
src/modules/content/public.ts     ziyaretçi sorguları (filtre her zaman visibility.ts'ten)
src/editor/**                     editör ve içerik gösterimi
src/lib/onbellek.ts               önbellek yenileme
src/ui/yonetim/**                 IcerikDurumu, Bildirim, Anahtar, MedyaSecici
src/ui/site/**                    UstBilgi, AltBilgi, GezinmeBaglantisi
app/(site)/**                     bütün ziyaretçi sayfaları
app/page.tsx                      bugünkü ana sayfa yer tutucusu (B-47'de app/(site)'a taşınır)
app/not-found.tsx, app/error.tsx, app/global-error.tsx   (B-27)
app/sitemap.ts, app/robots.ts
app/(admin)/yonetim/(panel)/page.tsx      gösterge paneli
app/(admin)/yonetim/(panel)/medya/**
app/(admin)/yonetim/(panel)/yazarlar/**
app/api/medya/**
prisma/schema/media.prisma, authors.prisma
e2e/site.spec.ts, e2e/medya.spec.ts, e2e/yazarlar.spec.ts, e2e/gosterge.spec.ts (+ mevcut e2e/blog.spec.ts)
app/gelistirme/bilesenler/bolumler/{yonetim,site,editor}.tsx
specs/{active,done,plans}/02??-*
```

`src/modules/content/visibility.ts` **Şerit A'nındır** (görünürlük kuralı, SA-2). Buğra'nın `public.ts`'i onu yalnız çağırır; kuralın değişmesi gerekirse Baki'nin işidir.

### 4.3 Ortak dosyalar

**Dondurulmuş** (T-0'dan sonra yalnız "ortak" PR ile, ikinizin onayıyla): `package.json` scripts bölümü, `playwright.config.ts`, `vitest.config.ts`, `.dependency-cruiser.cjs`, `eslint.config.mjs`, `tsconfig.json`, `next.config.ts`, `prisma.config.ts`, `prisma/schema/_temel.prisma`, `app/layout.tsx`, `app/globals.css`, `app/gelistirme/bilesenler/page.tsx`, `.github/**`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `docs/process.md`, `docs/sahiplik.json`, `src/modules/db/**`.

**Bağımlılık ekleme** (`package.json` dependencies + `package-lock.json`): yeni paket gerekince `deps/<paket>` adlı, yalnız o paketi ekleyen ayrı, küçük bir PR açılır ve aynı gün birleştirilir; diğer kişi kendi dalını `main`'e göre günceller (`git merge main`, çakışırsa `package-lock.json`'ı `main`'den alıp `npm install` çalıştırır). T-0, planlanan bilinen paketleri (zod, argon2, otplib) önceden kurar; böylece bu durum nadirdir. Lisans ve bakım kuralı aynen geçerli ([security.md](security.md)).

**Belgeler:** her paket kendi spec ve plan dosyasına yazar (çakışmaz). Ortak belgelerde (`docs/architecture.md`, `docs/conventions.md`, `docs/testing.md`, `specs/backlog.md`) T-0 her şerit için **ayrı bölüm** açar; herkes yalnız kendi bölümüne yazar. Ayrı bölümlere yapılan değişiklikler git'te çakışmaz. Bir şeridin bölümü dışında belge değişikliği gerekiyorsa ortak PR.

**Yukarıda yazmayan sahipler** (spec 0007): A — `prisma/seed.ts`, `scripts/hesap-olustur*`, `scripts/yedek*`, ham renk denetimi ve testi, `src/lib/result*`, `proxy.ts`, `e2e/tasarim.spec.ts`, `test/config/tokens.test.ts`, `.github/workflows/yedek.yml`; B — `src/lib/format-date*`, `src/modules/content/ziyaretci-sorgulari*`, `public/**`, `app/icon*`, `app/opengraph-image*`. Bir bileşenin görseli (ör. logo) bileşenin kendi klasöründe durur. Yeni bir yardımcı önce kendi modülüne konur; iki şeridin de kullanacağı `src/lib/` dosyası ortak PR ile gelir. Migration klasörü, zamandan hemen sonraki modülün sahibinindir (`20270101000000_media_ilk` → B, `…_content_media_id` → A). İkisine açık belgeler: `specs/backlog.md`, `docs/architecture.md`, `docs/conventions.md`, `docs/testing.md`, `docs/security.md`, `docs/decisions/**`, `.env.example`. Dal adları: [git.md](git.md).

**Sahiplik haritası** makinece okunur hâliyle `docs/sahiplik.json`'dadır (T-0); `npm run lanes` ve CI onu okur. Bu bölüm ile dosya çelişirse dosya geçerlidir ve bu bölüm düzeltilir.

## 5. T-0 — sözleşme altyapısı (B-37, spec 0007, Baki, gün 1)

Paralel çalışmadan önce **bir kez** ve **tek kişi** tarafından yapılır; birleşene kadar Buğra kurulumla ve B-46'nın spec'iyle ilgilenir (spec yazmak dosya çakışması yaratmaz). T-0 davranış değiştirmez; normal süreçten geçer (spec → plan → build → inceleme Buğra'da → verify → ship).

1. **Prisma şemasını klasöre böl** (K-1): `prisma/schema/_temel.prisma` (generator + datasource), `prisma/schema/content.prisma` (bugünkü `Post`), boş `auth/taxonomy/settings/media/authors.prisma`. `prisma.config.ts` `schema: "prisma/schema"`. Migration üretilmez (şema aynı); `npx prisma validate` ve `npm run verify` yeşil.
2. **Bileşen sayfasını bölümlere ayır** (K-3): `app/gelistirme/bilesenler/bolumler/` altında her şerit bölümü için bir dosya; `page.tsx` hepsini sırayla gösterir ve bir daha değişmez.
3. **Klasörleri ve sözleşme taslaklarını aç** (K-4…K-11): her sözleşmenin dosyası, tipi ve fonksiyon imzası; içi en basit güvenli hâliyle (aşağıda her biri için yazılı). Taslakların her birinin bir birim testi var: imza değişirse test kırmızı. Ayrıca `app/(admin)/yonetim/(panel)/page.tsx` (Buğra'nın gösterge paneli) ilk satırında `requireSession()` çağıran bir yer tutucu olarak açılır, ve herkesi girişe yönlendirir. B-33 panel yerleşimini bu kapalı sayfada değil, bileşen sayfasının "panel" bölümünde geliştirir (spec 0007, D-2).
4. **Test yollarını genelleştir**: `vitest.config.ts` birim projesi `src/**/*.test.ts` ve `test/**/*.test.ts` (entegrasyon `*.int.test.ts` hariç); böylece yeni test klasörü için kimse yapılandırmaya dokunmaz.
5. **Şerit denetimi**: `docs/sahiplik.json` + `scripts/check-lanes.ts` + `npm run lanes` + CI adımı. Kural: dal `feature/01xx-…` → yalnız A dosyaları; `feature/02xx-…` → yalnız B dosyaları; `deps/…` → yalnız `package.json` dependencies ve `package-lock.json`; `chore/ortak-…` ve GitHub'ın açtığı `revert-<PR>-…` → her şey (ikinizin onayı GitHub'da zorunlu); `feature/0007-ekip-altyapisi` yalnız bu işin dalı olarak serbesttir. Tam tablo: spec 0007. Örnek dosyalı testiyle (0004'teki gibi).
6. **Bilinen bağımlılıkları kur**: zod, argon2, otplib — sürümleri o gün `npm view` ile denetlenip architecture.md'ye yazılır (lisans kuralı).
7. **Belgelerde şerit bölümleri**: backlog "Work packages" altında "Şerit A — Baki", "Şerit B — Buğra", "Ortak"; architecture.md, conventions.md (Known traps) ve testing.md'de şerit başlıkları.
8. **GitHub** (Baki, ayar; T-0 birleştikten ve Buğra daveti kabul ettikten sonra, önce yapılırsa hiçbir PR birleşemez): `main` korumasında onay sayısı 1 ("diğer kişi onaylamadan birleşmez"); `.github/CODEOWNERS` iki kişinin GitHub kullanıcı adıyla: her dosyada ikisi de sahip, GitHub incelemeyi PR'ı açmayan kişiden ister (şerit sahipliğini `npm run lanes` denetler; haritadan üretilseydi kendi dosyanı değiştirdiğinde kimseden inceleme istenmezdi).

## 6. Sözleşmeler

Her sözleşmenin **sahibi** içini doldurur; imzayı (dosya, ad, tip) değiştirmek **ortak PR** ister. Sözleşmedeki dışa açık adlar Türkçedir (var olan `requireSession` gibi adlar korunur); bunların içindeki kod ve bütün veritabanı adları İngilizcedir ([conventions.md](conventions.md), Language).

| # | Sözleşme | Sahibi | Kullanan | T-0 taslağı |
|---|---|---|---|---|
| K-1 | **Şema bölümü:** her modülün tabloları kendi `prisma/schema/<modül>.prisma` dosyasında. Modüller arası bağ **Prisma ilişkisi değil, düz kimlik alanıdır** (`coverMediaId String? @db.Uuid`, `authorId String @db.Uuid`); bütünlüğü sahibi modülün fonksiyonu korur. Böylece iki dosyaya birden ilişki alanı yazmak gerekmez. Migration'lar yalnız ekleme yönünde; her PR en fazla bir migration, adı `<zaman>_<modül>_<ne>`; PR'dan önce `main`'de yeni migration varsa kendi migration'ını silip `npm run db:migrate` ile yeniden üret (zaman sırası doğru kalsın). | Her modülün sahibi | — | Klasör ve boş dosyalar |
| K-2 | **Arayüz klasörleri:** paylaşılan bileşenler `src/ui/<alan>/` altında, dışarıya yalnız `src/ui/<alan>/index.ts`'ten. Bir alan başka alanın iç dosyasını içe aktarmaz. | Alanın sahibi | Herkes | Boş `index.ts`'ler |
| K-3 | **Bileşen sayfası bölümleri:** `app/gelistirme/bilesenler/bolumler/<bölüm>.tsx`, her biri `export default function Bolum()`; sıra `page.tsx`'te sabit: temeller, etkilesim, yonetim, panel, site, editor. | Bölümün sahibi | — | "Henüz yok" yazan bölümler |
| K-4 | **Erişim:** `src/modules/auth/index.ts` → `requireSession(): Promise<Oturum>`; `type Oturum = { kullaniciId: string; eposta: string; ad: string }`. Oturum yoksa `/yonetim/giris`'e yönlendirir. Her panel sayfası, Server Action, rota işleyicisi **ve panel yerleşimi** ilk satırında çağırır ([security.md](security.md)); yerleşim sayfadan bağımsız çizildiği için yalnız sayfanın denetlemesi yetmez. | A | B (medya, yazarlar, gösterge) | **Her zaman yönlendiren** (yani reddeden) bir fonksiyon: B-38 bitmeden hiçbir panel sayfası açılmaz — güvenli varsayılan |
| K-5 | **Editör:** `src/editor/index.ts` → `type IcerikBelgesi` (JSON belge), `IcerikEditoru` (`src/editor/icerik-editoru.client.tsx`; props `{ deger: IcerikBelgesi; degisince: (d: IcerikBelgesi) => void; etiket: string }`), `IcerikGosterimi` (sunucu bileşeni, props `{ belge: IcerikBelgesi }`), `icerikMetni(belge): string` (okuma süresi için düz metin), `bosBelge(): IcerikBelgesi`. Gösterim HTML'i asla ham basmaz (XSS). | B | A (B-42 formlar, B-43 okuma süresi) | Düz metin `<textarea>` + paragraflardan oluşan JSON |
| K-6 | **Önbellek:** `src/lib/onbellek.ts` → `icerikDegisti(tur: "BLOG" \| "NEWS", slug: string, eskiSlug?: string): Promise<void>`. Yayımla, yayından kaldır, sil, slug değiştir sonrasında çağrılır. | B | A (B-42, B-43) | Boş fonksiyon (bugün sayfalar önbelleksiz) |
| K-7 | **Medya:** `src/modules/media/index.ts` → `type Medya = { id; ad; url; altMetin; genislik; yukseklik; tur }`, `medyaGetir(id): Promise<Medya \| null>`, `kullanimlariGuncelle(icerikId: string, medyaIdleri: string[]): Promise<void>` (BR-7 sayacı), `icerikSilindi(icerikId): Promise<void>`. Seçici bileşen `src/ui/yonetim` → `MedyaSecici` (props `{ deger: string \| null; degisince: (id: string \| null) => void }`). | B | A (B-41, B-42) | `null` döndüren / hiçbir şey yapmayan fonksiyonlar; seçici "Henüz yok" yazar |
| K-8 | **Kategori/etiket:** `src/modules/taxonomy/index.ts` (panel) ve `taxonomy/public.ts` → `yayindakiKategoriler(): Promise<Kategori[]>`, `kategoriGetir(slug): Promise<Kategori \| null>`; `type Kategori = { id; ad; slug }`. Kategori silinince içerik "Kategorisiz" olur: taxonomy, `content`'in `kategoriKaldirildi(kategoriId)` fonksiyonunu çağırır (A içinde). | A | B (B-53) | Boş liste döndüren fonksiyonlar |
| K-9 | **Ziyaretçi içeriği:** `src/modules/content/public.ts` ve testlerden çağrılabilen `ziyaretci-sorgulari.ts` (B) — her sorgu `visibility.ts`'teki `gorunurKosulu(tur, now)`'u (A) `AND` içinde kullanır, kuralı kopyalamaz. A'nın şema değişiklikleri **yalnız ekleme** (yeni alanlar boş olabilir) olduğu için B'nin sorguları kırılmaz. | B (dosya), A (kural) | site sayfaları | Bugünkü `getVisibleBlogPost` |
| K-10 | **Yazar:** `src/modules/authors/index.ts` → `yazarProfili(kullaniciId): Promise<YazarProfili \| null>`; `type YazarProfili = { kullaniciId; ad; unvan; biyografi; uzmanliklar: string[]; sosyalBaglantilar: { tur; url }[]; fotografMedyaId: string \| null }`. İçerik, yazarı `auth` kullanıcı kimliğiyle tutar. | B | A (listeler), B (site) | `null` |
| K-11 | **Ayarlar:** `src/modules/settings/index.ts` (panel) ve `settings/public.ts` → `siteAyarlari(): Promise<{ siteAdi; aciklama; sayfaBasinaIcerik; otomatikOkumaSuresi }>`. | A | B (site), A (okuma süresi) | Sabit varsayılanlar (`sayfaBasinaIcerik: 10`, `otomatikOkumaSuresi: true`) |
| K-12 | **Adresler:** (panel sayfaları `(panel)`, giriş ve şifre ekranları `(giris)` klasör grubunda; grup adı adreste görünmez) panel `/yonetim` (B), `/yonetim/giris` ve şifre ekranları (A), `/yonetim/bloglar`, `/yonetim/haberler`, `/yonetim/kategoriler`, `/yonetim/ayarlar` (A), `/yonetim/medya`, `/yonetim/yazarlar` (B). Site: `/`, `/blog`, `/blog/[slug]`, `/haberler`, `/haberler/[slug]`, `/hakkimizda`, `/kategori/[slug]` (B). Kenar çubuğundaki bağlantılar bu tabloyla sabit (B-33). | Tablodaki | — | — |
| K-13 | **Uçtan uca testler:** her şerit kendi `e2e/<alan>.spec.ts` dosyasına yazar. Panel testleri girişi `e2e/yardimci/giris.ts` → `girisYap(page)` ile yapar (A, B-39 teslim eder). Testler kendi verisini kendi oluşturur; başka testin verisine güvenmez. | Dosyanın sahibi | — | `girisYap` "henüz yok" hatası atar |
| K-14 | **Tasarım değerleri:** yalnız `app/theme.css` (A). B yeni bir renk/değer isterse A'ya iş açar; Figma'daki her değişiklik önce `design/figma-tokens.json`'a. | A | Herkes | — (spec 0006) |

Sözleşme değişikliği: ortak PR + ikinizin onayı + `docs/decisions/` altında kısa bir kayıt (yalnız imza değişiyorsa ekip-plani.md'deki satırı güncellemek yeter).

## 7. Süreç — iki kişiyle

| Kapı | Kim | Not |
|---|---|---|
| Spec onayı | Paketin sahibi | Hassas alanda (SA-1/2/3) diğer kişi de okur ve onay satırına adını yazar |
| Plan onayı | Paketin sahibi | Hassas alanda **ikiniz** |
| REVIEW | **Diğer kişi**, kendi Claude oturumunda `/feature-review NNNN` (ya da process.md'deki REVIEW adımı) | Bulgular plandaki triyaj tablosuna |
| Triyaj | Paketin sahibi | Real bulgular sahibinin düzeltme turunda |
| VERIFY | Sahibinin **ayrı** oturumu ya da diğer kişi | Hassas alanda diğer kişi |
| Ship + birleştirme | Sahibi ship eder; **diğer kişi GitHub'da onaylar**, CI yeşil, sonra birleşir | `main` koruması onay ister (T-0 ayarı) |

Günlük düzen:

- **Sabah 15 dakika:** dün ne birleşti, bugün ne açılacak, bekleme noktası var mı (S-n), kimin PR'ı inceleme bekliyor.
- **İnceleme önceliği:** diğerinin PR'ını incelemek kendi işinden önce gelir; hedef aynı gün.
- **Dalı güncel tut:** her sabah `git fetch` ve `git merge origin/main` (paylaşılan geçmişte rebase yok; [git.md](git.md)).
- **Küçük PR:** bir paket büyürse spec'i bölün (process.md: ~10 ölçütten fazlası bölünür); iki günden uzun açık kalan PR çakışma riskini büyütür.
- **Takılınca:** sözleşmenin karşı tarafı gecikiyorsa taslakla devam et; sözleşmenin yanlış olduğunu düşünüyorsan ortak PR öner, kendi başına imzayı değiştirme.

## 8. Riskler

| Risk | Olasılık | Önlem |
|---|---|---|
| Prisma 7 çok dosyalı şema beklenmedik davranır | Orta | T-0'ın ilk adımı; `verify` + `prisma validate` + bir deneme migration'ı ile kanıtlanır; olmazsa tek dosyada şerit bölümleri + "yalnız kendi bölümün" kuralına dönülür ve bu plan güncellenir |
| İki şeritten migration'lar aynı gün birleşir | Orta | K-1 kuralı (birleşmeden önce `main`'e göre yeniden üret); migration'lar farklı tablolara dokunduğu için sıra sorun olmaz |
| Editör kararı (B-15) gecikir, B-42 bekler | Düşük | K-5 taslağı aynı arayüzle çalışır; B-42 editörü beklemez |
| Hassas alan paketleri (B-38, B-105, B-108, B-46) incelemede uzar | Orta | Planlarda "bilerek bozma" adımları baştan yazılır; inceleme aynı gün |
| Neon 10 dal sınırı (iki kişi × açık PR'lar) | Düşük | Birleşen dal otomatik silinir; aynı anda açık PR sayısı kişi başı en fazla 3 |
| Bir kişi hastalanır/izne çıkar | — | Takvimde her şeridin son haftasındaki paketler diğerine devredilebilir; sahiplik devri `docs/sahiplik.json`'da tek satırlık ortak PR |
| Vercel ön izlemesini Buğra göremez | Kesin | Baki "Share" bağlantısı verir ya da Buğra yerelde `npm run build && npm run start` ile bakar |

## 9. Bitti tanımı (proje)

Roadmap'teki P-2…P-9 çıkış ölçütlerinin hepsi kanıtlı; `npm run verify` yerelde ve CI'da yeşil; canlı alan adında yedeklenen ve izlenen site; Baki ve Buğra ilk içeriklerini panelden yardımsız yayımlamış.
