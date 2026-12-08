# Backlog

The task authority for this project: accepted phases and work packages, deferred findings and open
decisions. Nothing lands here without a person's decision. Phase scope and exit criteria live in
[the roadmap](../docs/roadmap.md); the approach and first-phase planned checks live in
[the implementation plan](../docs/implementation-plan.md).

## Phases

- **B-1** — Yürüyen iskelet — Phase: P-1 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-2** — Tasarım sistemi — Phase: P-2 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-3** — Güvenli erişim — Phase: P-3 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-4** — Kategoriler & Etiketler — Phase: P-4 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-5** — Medya — Phase: P-5 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-6** — Bloglar ve Haberler — Phase: P-6 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-7** — Yazarlar, Ayarlar, Gösterge Paneli — Phase: P-7 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-8** — Ziyaretçi sayfaları — Phase: P-8 — Kind: phase — Status: planned — Source: project-start 2026-12-08
- **B-9** — Yayına hazırlık — Phase: P-9 — Kind: phase — Status: planned — Source: project-start 2026-12-08

## Work packages

- **B-10** — Next.js iskeleti ve araçlar (TypeScript, ESLint, Prettier, Tailwind, Node 26, verify betikleri) — Phase: P-1 — Kind: work package — Status: done — Spec: [0001](done/0001-nextjs-iskeleti.md) — Source: project-start 2026-12-08
- **B-11** — Docker'da PostgreSQL 18.7, Prisma 7.10.1, en küçük Post modeli ve örnek veri — Phase: P-1 — Kind: work package — Status: done — Spec: [0002](done/0002-veritabani-temeli.md) — Source: project-start 2026-12-08
- **B-12** — `content/public` girişi ve `/blog/[slug]` dikey dilimi — Phase: P-1 — Kind: work package — Status: done — Spec: [0003](done/0003-ilk-blog-sayfasi.md) — Source: project-start 2026-12-08
- **B-13** — dependency-cruiser ile FD-1…FD-4 denetimi — Phase: P-1 — Kind: work package — Status: active — Spec: [0004](active/0004-mimari-sinir-denetimi.md) — Source: project-start 2026-12-08
- **B-14** — GitHub Actions CI, Vercel ve Neon bağlantısı — Phase: P-1 — Kind: work package — Status: planned — Source: project-start 2026-12-08

## Deferred decisions

- **B-15** — Editör kütüphanesi (biçimlendirme ve kod bloklu zengin metin) — Phase: P-6 — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: P-6 başında Tiptap ile küçük bir deneme; içerik JSON olarak saklanacak ([security.md](../docs/security.md)) — deferred by Abdulbaki Imsal, 2026-12-08, seçim içerik aşamasında yapılınca daha az bilinmeyenle yapılır
- **B-16** — Erişilebilirlik (uptime) izleme servisi — Phase: P-9 — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: ücretsiz katmanı olan bir servis, karar anında sınırları kontrol edilerek — deferred by Abdulbaki Imsal, 2026-12-08, canlı alan adı P-9'da belli olacak
- **B-17** — Vercel Hobby'den Pro'ya geçiş — Phase: none — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: reklam, sponsorluk ya da başka bir gelir başlamadan önce Pro'ya geçmek (Hobby yalnız ticari olmayan kullanım içindir) — deferred by Abdulbaki Imsal, 2026-12-08, ilk sürümde gelir yok
- **B-18** — 2. sürüm: arama ve iletişim formu — Phase: none — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: arama için PostgreSQL tam metin araması (Türkçe yapılandırma), iletişim formu için Resend + spam koruması — deferred by Abdulbaki Imsal, 2026-12-08, ilk sürümü kısaltmak için
- **B-19** — Ekip arkadaşı için başlangıç belgesi ve strict moda geçiş değerlendirmesi — Phase: none — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: ekip arkadaşı katılırken bu belgelerden kısa bir başlangıç rehberi yazmak ve iki kişiyle lite/strict kararını yeniden vermek — deferred by Abdulbaki Imsal, 2026-12-08, ekip arkadaşı sonra katılacak
- **B-20** — Tasarım eksikleri: Haberler listesinin yükleniyor ve sonuç yok ekranları, tablet ekranları, boş hâller — Phase: P-8 — Kind: deferred decision — Source: project-start 2026-12-08 — öneri: ilgili aşamanın spec'i yazılırken Figma'ya eklenmesi — deferred by Abdulbaki Imsal, 2026-12-08, backend'i bekletmiyor
- **B-21** — Node sürümü yükseltilirken `package.json` `engines.node` üst sınırını (`<27`) ve architecture.md "What this machine needs" satırını birlikte güncellemek — Phase: none — Kind: deferred decision — Source: spec 0001 review round 1 — öneri: Node 28 LTS'ye geçiş kendi değişikliği olarak yapılsın — deferred by Abdulbaki Imsal, 2026-12-08, plan bu sınırı bilerek koydu; bugün etkisi yok
- **B-22** — `npm ci` eşleşme uyarısı: `eslint-config-next` 16.5.1 içindeki `eslint-plugin-import` 2.32.0 ESLint ≤9 istiyor, projede ESLint 10.16.0 — Phase: none — Kind: deferred decision — Source: spec 0001 VERIFY 2026-12-08 — öneri: Next.js eklentisi ESLint 10'u resmi olarak desteklediğinde sürümleri gözden geçir; bugün hiçbir doğrulama adımını kırmızıya çevirmiyor — deferred by Abdulbaki Imsal, 2026-12-08, engel değil
- **B-23** — `effect` override'ını (3.22.6) kaldırmak: Prisma `@prisma/config`'in `effect` sabitlemesini düzeltilmiş bir sürüme çektiğinde; ayrıca Testcontainers zincirindeki orta seviye `glob`/`minimatch` açıklarını (yalnız testlerde) yeni sürüm çıkınca gözden geçirmek; Prisma yükseltmesinde `test/integration/global-setup.ts`'in çağırdığı `prisma/build/index.js` yolunun hâlâ geçerli olduğunu denetlemek (spec 0002 review round 1, bulgu 4) — Phase: none — Kind: deferred decision — Source: spec 0002 build A-1 — öneri: her Prisma/Testcontainers sürüm yükseltmesinde `npm audit` ile yeniden bak — deferred by Abdulbaki Imsal, 2026-12-08, düzeltme bugün üst paketlerde yok
- **B-24** — B-12 planında çözülecek iki nokta: (1) `server-only`, `react-server` koşulu dışında içe aktarılınca hata verir; `src/modules/db/index.ts`'e eklenirse `prisma/seed.ts` (tsx) ve entegrasyon testleri (Vitest) kırılır — `server-only` yalnız uygulamanın kullandığı girişlere konmalı; (2) `seedExamplePosts`'in `content` modülünün genel girişinden açılması — `content/public` ve panel girişleri ayrılırken yeri yeniden değerlendirilmeli — Phase: P-1 — Kind: deferred decision — Source: spec 0002 review round 1, bulgu 2 ve 5 — öneri: B-12'nin PLAN aşamasında ele alınsın — deferred by Abdulbaki Imsal, 2026-12-08, bugün kodda sorun yok; çözüm B-12'nin kapsamında — Çözüldü: [spec 0003](done/0003-ilk-blog-sayfasi.md) (`server-only` yalnız `content/public.ts`'te; `seedExamplePosts` genel girişten kaldırıldı, `prisma/seed.ts` `content/seed`'den alıyor)
- **B-25** — Sorgu fonksiyonlarında "bulunamadı" için `null` mı `Result` (`NOT_FOUND`) mı dönülecek: conventions.md'deki hata kalıbını sorgular için netleştirmek (bugün `findVisibleBlogPost` `null` dönüyor) — Phase: P-6 — Kind: deferred decision — Source: spec 0003 review round 1, bulgu 6 — öneri: content modülünün panel API'leri P-6'da büyürken karar verilip conventions.md'ye yazılsın — deferred by Abdulbaki Imsal, 2026-12-08, bugün tek sorgu var ve davranış doğru
- **B-26** — `e2e/blog.spec.ts` `DATABASE_URL` yoksa açık bir hata vermeli (bugün `createPrismaClient(process.env.DATABASE_URL ?? "")`); test `npm run test:e2e` dışında, örn. `npx playwright test` ile çalıştırılırsa yanıltıcı davranır — Phase: P-1 — Kind: deferred decision — Source: spec 0003 review round 2, bulgu 1 — öneri: B-14'te uçtan uca testlerin CI'da çalıştırılma biçimi kurulurken eklensin — deferred by Abdulbaki Imsal, 2026-12-08, `npm run verify` yolunda etkisi yok
- **B-27** — Türkçe 404 ve genel hata (500) sayfaları: bugün Next.js'in İngilizce varsayılan sayfaları gösteriliyor ("This page could not be found", "This page couldn't load"); product.md arayüzün yalnız Türkçe olmasını istiyor. Gizlilik açısından sorun yok (spec 0003: dört 404 aynı, 500 ayrıntısız) — Phase: P-8 — Kind: deferred decision — Source: spec 0003 ship gate — öneri: P-8'de Figma'daki 404 tasarımıyla birlikte `not-found.tsx` ve `error.tsx`/`global-error.tsx` Türkçe yapılsın; AC-2'deki "aynı 404" testi korunmalı — deferred by Abdulbaki Imsal, 2026-12-08, spec 0003 varsayılan sayfaları bilerek kabul etti
