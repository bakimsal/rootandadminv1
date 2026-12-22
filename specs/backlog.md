# Backlog

The task authority for this project: accepted phases and work packages, deferred findings and open
decisions. Nothing lands here without a person's decision. Phase scope and exit criteria live in
[the roadmap](../docs/roadmap.md); the approach and first-phase planned checks live in
[the implementation plan](../docs/implementation-plan.md).

## Phases

- **B-1** — Yürüyen iskelet — Phase: P-1 — Kind: phase — Status: done (2026-12-09, spec 0001–0005) — Source: project-start 2026-12-08
- **B-2** — Tasarım sistemi — Phase: P-2 — Kind: phase — Status: active — Source: project-start 2026-12-08
- **B-3** — Güvenli erişim — Phase: P-3 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-4** — Kategoriler & Etiketler — Phase: P-4 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-5** — Medya — Phase: P-5 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-6** — Bloglar ve Haberler — Phase: P-6 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-7** — Yazarlar, Ayarlar, Gösterge Paneli — Phase: P-7 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-8** — Ziyaretçi sayfaları — Phase: P-8 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-9** — Yayına hazırlık — Phase: P-9 — Kind: phase — Status: planned — Source: project-start 2026-12-08

## Work packages

Her şerit yalnız kendi başlığının altındaki satırları değiştirir. Yeni kayıt numaraları çakışmasın: Şerit A `B-100`'den, Şerit B `B-200`'den başlar.

### Ortak ve biten (P-1, T-0)

- **B-10** — Next.js iskeleti ve araçlar (TypeScript, ESLint, Prettier, Tailwind, Node 26, verify betikleri) — Phase: P-1 — Kind: work package — Status: done — Spec: [0001](done/0001-nextjs-iskeleti.md) — Source: project-start 2026-12-08
- **B-11** — Docker'da PostgreSQL 18.7, Prisma 7.10.1, en küçük Post modeli ve örnek veri — Phase: P-1 — Kind: work package — Status: done — Spec: [0002](done/0002-veritabani-temeli.md) — Source: project-start 2026-12-08
- **B-12** — `content/public` girişi ve `/blog/[slug]` dikey dilimi — Phase: P-1 — Kind: work package — Status: done — Spec: [0003](done/0003-ilk-blog-sayfasi.md) — Source: project-start 2026-12-08
- **B-13** — dependency-cruiser ile FD-1…FD-4 denetimi — Phase: P-1 — Kind: work package — Status: done — Spec: [0004](done/0004-mimari-sinir-denetimi.md) — Source: project-start 2026-12-08
- **B-14** — GitHub Actions CI, Vercel ve Neon bağlantısı — Phase: P-1 — Kind: work package — Status: done — Spec: [0005](done/0005-ci-ve-canli-ortam.md) — Source: project-start 2026-12-08
- **B-30** — Tasarım temelleri: renk, yazı tipi, boşluk ve köşe değişkenleri, yazı tipleri, bileşen sayfası iskeleti, ham renk kodu yasağı — Phase: P-2 — Kind: work package — Status: done — Spec: [0006](done/0006-tasarim-temelleri.md) — Source: P-2 planlama 2026-12-09
- **B-37** — T-0: ekip sözleşmesi altyapısı — şema klasörü, bileşen sayfası bölümleri, sözleşme taslakları, şerit denetimi, bilinen bağımlılıklar — Phase: ortak — Kind: work package — Owner: Baki (spec 0007) — Status: done — Spec: [0007](done/0007-ekip-altyapisi.md) — Source: ekip planı 2026-12-20

### Şerit A — Baki

- **B-31** — Etkileşim bileşenleri: Düğme, Form alanı, Etiket/filtre, Simge, Logo — Phase: P-2 — Kind: work package — Owner: Şerit A — Baki (spec 0100) — Status: done — Spec: [0100](done/0100-etkilesim-bilesenleri.md) — Source: P-2 planlama 2026-12-09
- **B-33** — Panel yerleşimi: kenar çubuğu, üst çubuk, mobil menü — Phase: P-2 — Kind: work package — Owner: Şerit A — Baki (spec 0101) — Status: active — Spec: [0101](active/0101-panel-yerlesimi.md) — Source: P-2 planlama 2026-12-09
- **B-38** — Erişim çekirdeği: kullanıcı, argon2id, oturum, `requireSession`, kilit, TOTP, yedek kod, sıfırlama, hesap betiği, Resend — Phase: P-3 — Kind: work package — Owner: Şerit A — Baki (spec 0102) — Status: planned — Source: ekip planı 2026-12-20
- **B-39** — Giriş ekranları ve e2e giriş yardımcısı — Phase: P-3 — Kind: work package — Owner: Şerit A — Baki (spec 0103) — Status: planned — Source: ekip planı 2026-12-20
- **B-40** — Kategoriler ve etiketler — Phase: P-4 — Kind: work package — Owner: Şerit A — Baki (spec 0104) — Status: planned — Source: ekip planı 2026-12-20
- **B-41** — İçerik modeli genişlemesi ve Blog/Haber listeleri — Phase: P-6 — Kind: work package — Owner: Şerit A — Baki (spec 0105) — Status: planned — Source: ekip planı 2026-12-20
- **B-42** — İçerik formları, durum geçişleri, BR-3, ayrılma uyarısı, silme onayı — Phase: P-6 — Kind: work package — Owner: Şerit A — Baki (spec 0106) — Status: planned — Source: ekip planı 2026-12-20
- **B-43** — Slug yönlendirmesi, okuma süresi, önem seviyesi ve CVE — Phase: P-6 — Kind: work package — Owner: Şerit A — Baki (spec 0107) — Status: planned — Source: ekip planı 2026-12-20
- **B-44** — Ayarlar — Phase: P-7 — Kind: work package — Owner: Şerit A — Baki (spec 0108) — Status: planned — Source: ekip planı 2026-12-20
- **B-45** — Yedek ve geri yükleme, güvenlik başlıkları, canlı yazar hesapları, B-29 — Phase: P-9 — Kind: work package — Owner: Şerit A — Baki (spec 0109) — Status: planned — Source: ekip planı 2026-12-20

### Şerit B — Buğra

- **B-32** — Yönetim bileşenleri: İçerik durumu, Bildirim, Anahtar — Phase: P-2 — Kind: work package — Owner: Şerit B — Buğra (spec 0202) — Status: planned — Source: P-2 planlama 2026-12-09
- **B-34** — Site üst ve alt bilgisi, gezinme bağlantısı — Phase: P-2 — Kind: work package — Owner: Şerit B — Buğra (spec 0201) — Status: planned — Source: P-2 planlama 2026-12-09
- **B-46** — Medya çekirdeği (ekransız): yükleme hattı, SVG temizliği, depo bağdaştırıcıları, kullanım sayısı — Phase: P-5 — Kind: work package — Owner: Şerit B — Buğra (spec 0200) — Status: planned — Source: ekip planı 2026-12-20
- **B-47** — Ziyaretçi sayfaları 1: Ana Sayfa, Bloglar, Blog detay — Phase: P-8 — Kind: work package — Owner: Şerit B — Buğra (spec 0203) — Status: planned — Source: ekip planı 2026-12-20
- **B-48** — Ziyaretçi sayfaları 2: Haberler, Haber detay, Hakkımızda, Türkçe 404/500 (B-27), hâller — Phase: P-8 — Kind: work package — Owner: Şerit B — Buğra (spec 0204) — Status: planned — Source: ekip planı 2026-12-20
- **B-49** — Medya ekranları ve `MedyaSecici` — Phase: P-5 — Kind: work package — Owner: Şerit B — Buğra (spec 0205) — Status: planned — Source: ekip planı 2026-12-20
- **B-50** — Editör (B-15) ve içerik gösterimi — Phase: P-6 — Kind: work package — Owner: Şerit B — Buğra (spec 0206) — Status: planned — Source: ekip planı 2026-12-20
- **B-51** — Yazarlar — Phase: P-7 — Kind: work package — Owner: Şerit B — Buğra (spec 0207) — Status: planned — Source: ekip planı 2026-12-20
- **B-52** — Gösterge Paneli — Phase: P-7 — Kind: work package — Owner: Şerit B — Buğra (spec 0208) — Status: planned — Source: ekip planı 2026-12-20
- **B-53** — Ziyaretçi sayfalarında tam içerik modeli, site haritası, meta, önbellek ve yenileme — Phase: P-8 — Kind: work package — Owner: Şerit B — Buğra (spec 0209) — Status: planned — Source: ekip planı 2026-12-20
- **B-54** — Uptime izleme (B-16), alan adları, Lighthouse — Phase: P-9 — Kind: work package — Owner: Şerit B — Buğra (spec 0210) — Status: planned — Source: ekip planı 2026-12-20

## Deferred decisions

- **B-15** — Editör kütüphanesi (biçimlendirme ve kod bloklu zengin metin) — Phase: P-6 — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: P-6 başında Tiptap ile küçük bir deneme; içerik JSON olarak saklanacak ([security.md](../docs/security.md)) — deferred by Abdulbaki Imsal, 2026-12-08, seçim içerik aşamasında yapılınca daha az bilinmeyenle yapılır
- **B-16** — Erişilebilirlik (uptime) izleme servisi — Phase: P-9 — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: ücretsiz katmanı olan bir servis, karar anında sınırları kontrol edilerek — deferred by Abdulbaki Imsal, 2026-12-08, canlı alan adı P-9'da belli olacak
- **B-17** — Vercel Hobby'den Pro'ya geçiş — Phase: none — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: reklam, sponsorluk ya da başka bir gelir başlamadan önce Pro'ya geçmek (Hobby yalnız ticari olmayan kullanım içindir) — deferred by Abdulbaki Imsal, 2026-12-08, ilk sürümde gelir yok
- **B-18** — 2. sürüm: arama ve iletişim formu — Phase: none — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: arama için PostgreSQL tam metin araması (Türkçe yapılandırma), iletişim formu için Resend + spam koruması — deferred by Abdulbaki Imsal, 2026-12-08, ilk sürümü kısaltmak için
- **B-19** — Ekip arkadaşı için başlangıç belgesi ve strict moda geçiş değerlendirmesi — Phase: none — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: ekip arkadaşı katılırken bu belgelerden kısa bir başlangıç rehberi yazmak ve iki kişiyle lite/strict kararını yeniden vermek — deferred by Abdulbaki Imsal, 2026-12-08, ekip arkadaşı sonra katılacak — Çözüldü: [devir.md](../docs/devir.md), [ekip-plani.md](../docs/ekip-plani.md), [karar 0005](../docs/decisions/0005-iki-kisilik-calisma.md) (2026-12-20; mod lite kalır, inceleme diğer kişide)
- **B-20** — Tasarım eksikleri: Haberler listesinin yükleniyor ve sonuç yok ekranları, tablet ekranları, boş hâller — Phase: P-8 — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: ilgili aşamanın spec'i yazılırken Figma'ya eklenmesi — deferred by Abdulbaki Imsal, 2026-12-08, backend'i bekletmiyor
- **B-21** — Node sürümü yükseltilirken `package.json` `engines.node` üst sınırını (`<27`) ve architecture.md "What this machine needs" satırını birlikte güncellemek — Phase: none — Kind: deferred decision — Source: spec 0001 review round 1 — öneri: Node 28 LTS'ye geçiş kendi değişikliği olarak yapılsın — deferred by Abdulbaki Imsal, 2026-12-08, plan bu sınırı bilerek koydu; bugün etkisi yok
- **B-22** — `npm ci` eşleşme uyarısı: `eslint-config-next` 16.5.1 içindeki `eslint-plugin-import` 2.32.0 ESLint ≤9 istiyor, projede ESLint 10.16.0 — Phase: none — Kind: deferred decision — Source: spec 0001 VERIFY 2026-12-08 — öneri: Next.js eklentisi ESLint 10'u resmi olarak desteklediğinde sürümleri gözden geçir; bugün hiçbir doğrulama adımını kırmızıya çevirmiyor — deferred by Abdulbaki Imsal, 2026-12-08, engel değil
- **B-23** — `effect` override'ını (3.22.6) kaldırmak: Prisma `@prisma/config`'in `effect` sabitlemesini düzeltilmiş bir sürüme çektiğinde; ayrıca Testcontainers zincirindeki orta seviye `glob`/`minimatch` açıklarını (yalnız testlerde) yeni sürüm çıkınca gözden geçirmek; Prisma yükseltmesinde `test/integration/global-setup.ts`'in çağırdığı `prisma/build/index.js` yolunun hâlâ geçerli olduğunu denetlemek (spec 0002 review round 1, bulgu 4) — Phase: none — Kind: deferred decision — Source: spec 0002 build A-1 — öneri: her Prisma/Testcontainers sürüm yükseltmesinde `npm audit` ile yeniden bak — deferred by Abdulbaki Imsal, 2026-12-08, düzeltme bugün üst paketlerde yok — Ek (spec 0007, A-1): `mysql2` override'ı (3.27.0, GHSA-f763-mv98-7rv9) da Prisma düzeltilmiş sürümü getirince kaldırılır
- **B-24** — B-12 planında çözülecek iki nokta: (1) `server-only`, `react-server` koşulu dışında içe aktarılınca hata verir; `src/modules/db/index.ts`'e eklenirse `prisma/seed.ts` (tsx) ve entegrasyon testleri (Vitest) kırılır — `server-only` yalnız uygulamanın kullandığı girişlere konmalı; (2) `seedExamplePosts`'in `content` modülünün genel girişinden açılması — `content/public` ve panel girişleri ayrılırken yeri yeniden değerlendirilmeli — Phase: P-1 — Kind: deferred decision — Source: spec 0002 review round 1, bulgu 2 ve 5 — öneri: B-12'nin PLAN aşamasında ele alınsın — deferred by Abdulbaki Imsal, 2026-12-08, bugün kodda sorun yok; çözüm B-12'nin kapsamında — Çözüldü: [spec 0003](done/0003-ilk-blog-sayfasi.md) (`server-only` yalnız `content/public.ts`'te; `seedExamplePosts` genel girişten kaldırıldı, `prisma/seed.ts` `content/seed`'den alıyor)
- **B-25** — Sorgu fonksiyonlarında "bulunamadı" için `null` mı `Result` (`NOT_FOUND`) mı dönülecek: conventions.md'deki hata kalıbını sorgular için netleştirmek (bugün `findVisibleBlogPost` `null` dönüyor) — Phase: P-6 — Kind: deferred decision — Source: spec 0003 review round 1, bulgu 6 — öneri: content modülünün panel API'leri P-6'da büyürken karar verilip conventions.md'ye yazılsın — deferred by Abdulbaki Imsal, 2026-12-08, bugün tek sorgu var ve davranış doğru
- **B-26** — `e2e/blog.spec.ts` `DATABASE_URL` yoksa açık bir hata vermeli (bugün `createPrismaClient(process.env.DATABASE_URL ?? "")`); test `npm run test:e2e` dışında, örn. `npx playwright test` ile çalıştırılırsa yanıltıcı davranır — Phase: P-1 — Kind: deferred decision — Source: spec 0003 review round 2, bulgu 1 — öneri: B-14'te uçtan uca testlerin CI'da çalıştırılma biçimi kurulurken eklensin — deferred by Abdulbaki Imsal, 2026-12-08, `npm run verify` yolunda etkisi yok — Çözüldü: [spec 0005](done/0005-ci-ve-canli-ortam.md), AC-9 (`e2e/blog.spec.ts` `DATABASE_URL`'siz Türkçe hatayla durur)
- **B-27** — Türkçe 404 ve genel hata (500) sayfaları: bugün Next.js'in İngilizce varsayılan sayfaları gösteriliyor ("This page could not be found", "This page couldn't load"); product.md arayüzün yalnız Türkçe olmasını istiyor. Gizlilik açısından sorun yok (spec 0003: dört 404 aynı, 500 ayrıntısız) — Phase: P-8 — Kind: deferred decision — Source: spec 0003 ship gate — öneri: P-8'de Figma'daki 404 tasarımıyla birlikte `not-found.tsx` ve `error.tsx`/`global-error.tsx` Türkçe yapılsın; AC-2'deki "aynı 404" testi korunmalı; ayrıca bugün eşleşmeyen adreslerin 404 başlığı "rootandadmin", sayfa içinden verilen 404'lerinki "404: This page could not be found." — tek bir `app/not-found.tsx` ikisini birleştirmeli (spec 0006, A-2) — deferred by Abdulbaki Imsal, 2026-12-08, spec 0003 varsayılan sayfaları bilerek kabul etti
- **B-28** — FD-1 ve FD-4 dolaylı yolları da yakalasın: bugün yalnız doğrudan içe aktarma denetleniyor; `*.client.tsx → helper.tsx → src/modules/…` ve `app/(site)/… → src/lib/… → src/modules/<modül>/visibility.ts` geçiyor. dependency-cruiser `reachable` kuralı ve örnek dosyalı testiyle — Phase: P-2 — Kind: deferred decision — Source: spec 0004 review round 1, L-1 — öneri: tarayıcı bileşenleri P-2'de çoğalırken eklensin — deferred by Abdulbaki Imsal, 2026-12-08, bugün kod küçük ve spec doğrudan içe aktarmayı seçti
- **B-29** — Örnek verinin canlıdan kaldırılması: canlı Neon veritabanında spec 0002'nin üç örnek yazısı var (`ornek-yayinda-yazi`, `ornek-taslak-yazi`, `ornek-zamanlanmis-yazi`); ön izleme dalları da onları kopyalar. Ayrıca Vercel'de `DATABASE_URL` değişkenlerinin "Sensitive" yapılması (Vercel "Needs Attention" uyarısı) ve kullanılmayan `vercel-dev` Neon dalının gözden geçirilmesi — Phase: P-9 — Kind: deferred decision — Source: spec 0005 (A-4) — öneri: gerçek içerik girilmeden önce sil; `npm run smoke` o zaman gerçek bir yazıya göre güncellenir — deferred by Abdulbaki Imsal, 2026-12-08, bugün canlıda yalnız örnek veri var
- **B-35** — `text/muted` kontrastı: Figma'daki `text/muted` (#6b7280) `bg/base` (#0a0e14) üzerinde 3,98:1 (WCAG AA normal metin 4,5:1); `bg/surface`/`bg/elevated` üzerinde daha da düşük. Seçenekler: Figma'da rengi açmak (örn. 4,5:1'i sağlayan bir ton) ya da rengi yalnız büyük metin ve süs için kullanmak — Phase: P-2 — Kind: deferred decision — Source: spec 0006 öz-denetim G-1 — öneri: B-31 başlamadan Figma'da rengi açmak; bileşenlerde açıklama metni bu rengi kullanıyor olabilir — deferred by Abdulbaki Imsal, 2026-12-09, B-30 rengi değiştirmiyor — Çözüldü: Figma'da ve kodda `#848a98` (Abdulbaki Imsal; spec 0100)
- **B-36** — Ham renk denetiminin kalan açıkları: Tailwind keyfi özelliği (`[color:red]`) ve bileşik keyfi değer içinde adlandırılmış renk (`shadow-[0_0_4px_red]`) yakalanmıyor; `rgb(`/`#…` biçimleri ve `bg-[red]`, `text-[color:white]` yakalanıyor — Phase: P-2 — Kind: deferred decision — Source: spec 0006 doğrulama notu — öneri: B-31'de gölge ve kenarlık değerleri gelirken desen genişletilsin — deferred by Abdulbaki Imsal, 2026-12-09 ("kendi önerdiğin yollarla devam et"), ölçütün saydığı biçimler yakalanıyor — Çözüldü: iki biçim de yakalanıyor (spec 0100, AC-10)

### Yeni ertelenenler — Şerit A (Baki)

- **B-100** — `requireSession` çağırmayan yeni bir panel sayfasını, Server Action'ı ya da rota işleyicisini yakalayan denetim — Phase: P-3 — Kind: deferred decision — Source: spec 0007 review round 1, I-1 — öneri: B-38'de panel dosyalarını tarayan bir test — deferred by Abdulbaki Imsal, 2026-12-23, bugün tek panel sayfası var ve kapalı
- **B-101** — FD-1 yalnız `app/(site)`'ı kapsıyor; `app/sitemap.ts`, `app/robots.ts` ve `app/page.tsx` de modüllere yalnız `public.ts` ile erişmeli (INV-5) — Phase: P-8 — Kind: deferred decision — Source: spec 0007 review round 1, I-2 — öneri: en geç B-53'ten önce ortak PR ile kuralı genişletmek ([B-28](#deferred-decisions) ile birlikte) — deferred by Abdulbaki Imsal, 2026-12-23, bugün bu dosyalar içerik okumuyor
- **B-102** — Eksik sözleşmeler: gösterge panelinin taslak dahil sayıları ve sıradaki yayını (B-52), eski slug araması (B-43 → site sayfaları) — Phase: P-6 — Kind: deferred decision — Source: spec 0007 review round 1, I-3 — öneri: B-43 ve B-52'den önce ortak PR ile K tablosuna eklemek — deferred by Abdulbaki Imsal, 2026-12-23, ihtiyaç içerik modeli (B-41) belli olunca netleşir
- **B-103** — Form alanı kenarlığının karşıtlığı: `border/strong` (#2d3748) `bg/base` üzerinde 1,61:1; WCAG 2.2 AA kontrol sınırı için 3:1 ister, axe bunu ölçmez — Phase: P-2 — Kind: deferred decision — Source: spec 0100, D-7 — öneri: Figma'da ayrı ve daha açık bir alan kenarlığı rengi, en geç B-39'dan önce — deferred by Abdulbaki Imsal, 2026-12-22, bütün ekranları etkilediği için ayrıca görülüp seçilecek
- **B-104** — Panelin üst çubuğundaki bildirim zili (Figma `23:69018`): neyi bildireceği, okundu bilgisi ve nerede tutulacağı tanımlı değil — Phase: none — Kind: deferred decision — Source: spec 0101, D-2 — öneri: ilk sürüm kullanılmaya başlayınca iki yazarın gerçekten neyi kaçırdığına bakıp karar vermek — deferred by Abdulbaki Imsal, 2026-12-22, tanımsız bir düğme konmasın

### Yeni ertelenenler — Şerit B (Buğra)

- Henüz yok.
