# Spec 0001 — Next.js iskeleti ve araçlar

Status: In progress
Mode: lite
Plan: specs/plans/0001-plan.md
Sensitive area: none
Self-check: done

Backlog: B-10 (P-1 — Yürüyen iskelet)

## Intent

Geliştiriciler (bugün depo sahibi, yakında ekip arkadaşı) temiz bir klondan tek komutla uygulamayı kendi makinelerinde çalıştırabilmeli ve "bu kod iyi mi?" sorusunu tek komutla yanıtlayabilmelidir. Bu iş, sonraki her işin üzerine kurulacağı boş ama çalışan uygulamayı, sabitlenmiş sürümleri ve kod kalitesini denetleyen araçları getirir. Bilerek yapılmayanlar: veritabanı, içerik, testler, mimari sınır denetimi, CI ve yayına alma (B-11…B-14); tasarım sisteminin renkleri ve bileşenleri (P-2).

## Requirements

- R-1 — Temiz bir klonda bağımlılıklar kurulup geliştirme sunucusu başlatılınca tarayıcıda Türkçe bir yer tutucu sayfa açılır.
- R-2 — Proje desteklenen çalışma ortamı sürümünün altında bir sürümle kurulmaya çalışılırsa kurulum, nedenini söyleyen bir hatayla durur.
- R-3 — Bütün bağımlılıklar tam sürüme sabitlenmiştir; yeni eklenen bir bağımlılık da otomatik olarak tam sürümle kaydedilir.
- R-4 — Tek bir doğrulama komutu, şu an var olan bütün denetim adımlarını sırayla çalıştırır ve ilk kırmızı adımda başarısız olur.
- R-5 — Hızlı bir doğrulama komutu, yalnız hızlı adımları çalıştırır.
- R-6 — Tip hatası, kod kuralı ihlali ve biçim bozukluğu doğrulama komutunu kırmızıya çevirir.
- R-7 — Uygulama üretim için derlenebilir; derleme hatası doğrulama komutunu kırmızıya çevirir.

## User experience

- Tek ekran: kök adreste (`/`) yer tutucu sayfa. Sayfanın dili Türkçe olarak işaretlidir; başlığında ve içeriğinde "rootandadmin" adı ve sitenin yapım aşamasında olduğunu söyleyen kısa bir Türkçe metin vardır.
- Yükleniyor, boş, hata ve yetkisiz hâlleri yoktur: sayfa statik ve veri çekmiyor. Next.js'in varsayılan 404 ve hata sayfaları bu spec'te değiştirilmez.
- Tasarım bağlantısı yok; görsel kimlik P-2'de gelir. Erişilebilirlik: sayfanın `lang` özniteliği `tr`, tek bir `h1` başlığı var.

## Constraints and out of scope

- Teknoloji ve sürümler [architecture.md](../../docs/architecture.md)'de karar verildi: Node.js 26.14 LTS, npm, Next.js 16.5.1 (App Router), React 19.3.1, TypeScript strict, Tailwind CSS 4.3.5, ESLint, Prettier. TypeScript'in kesin sürümü bu işte, Next.js 16.5.1 şablonunun getirdiği sürüme sabitlenir ve architecture.md'ye yazılır.
- Klasör yapısı [architecture.md](../../docs/architecture.md) ile uyumlu: `app/` kökte, ileride `src/modules/` ve `src/components/`.
- Kapsam dışı: veritabanı ve Prisma (B-11), birim/entegrasyon/uçtan uca testler ve test çalıştırıcısı (B-11, B-12), dependency-cruiser (B-13), `npm audit` adımı ve CI (B-14), Vercel (B-14), tasarım değişkenleri ve bileşenler (P-2).
- Doğrulama komutunun eksik adımları (birim, entegrasyon, mimari sınırlar, açık taraması, uçtan uca) sonraki iş paketlerinde eklenir; bu spec yalnız var olan adımları bağlar ([testing.md](../../docs/testing.md)).

**Varsayımlar** (lite mod, hassas alan dışı; netleştirme soruları taslağa katıldı, her biri öneridir):

- A-1 — Yer tutucu sayfa düz metindir, Figma renkleri kullanılmaz. Öneri: renkler tek kaynaktan P-2'de gelsin, iki kez yapılmasın.
- A-2 — Desteklenmeyen Node sürümü kurulumu durdurur, uyarı vermekle kalmaz. Öneri: "bende çalışıyor" sorunlarını ilk günden önler.
- A-3 — Bu işte test çalıştırıcısı kurulmaz; doğrulama komutunun test adımı B-11/B-12'de eklenir. Öneri: ilk test gerçek bir davranışı sınasın, boş bir örnek test olmasın.
- A-4 — `app/` klasörü kökte durur (`src/app` değil). Öneri: architecture.md'deki FD-2 bu yapıya göre yazıldı.
- A-5 — Depoya ek bir README yazılmaz; çalıştırma komutları AGENTS.md'den bağlantılı belgelerde ve `package.json` betiklerinde. Öneri: ekip arkadaşı için başlangıç rehberi B-19'da.
- A-6 — Bu işte test çalıştırıcısı olmadığından (A-3) her ölçütün kanıtı, planın Criterion ↔ proof tablosunda yazılı tekrarlanabilir bir komut ve beklenen çıkış kodudur. AC-1'in otomatik duman testi B-12'de eklenir.
- A-7 — Satır sonları depoda LF'ye sabitlenir; Windows'ta da temiz bir klonda biçim denetimi yeşil olmalıdır (bu makinede git dosyaları CRLF'ye çeviriyor).
- A-8 — AC-2, nvm'de kurulu Node 22 ile denenir.

## Acceptance criteria

- [ ] AC-1 — Node 26 ile temiz bir klonda `npm ci` ardından `npm run dev` çalıştırılınca `http://localhost:3000` adresi 200 döner; sayfada `lang="tr"`, tek bir `h1` içinde "rootandadmin" ve yapım aşamasında olduğunu söyleyen Türkçe metin bulunur.
- [ ] AC-2 — Node 26'nın altındaki bir sürümle `npm ci` çalıştırılınca kurulum sıfır olmayan çıkış koduyla ve gerekli Node sürümünü belirten bir hatayla durur.
- [ ] AC-3 — `package.json`'daki her bağımlılık tam sürümdür (`^` ya da `~` yok); `next` 16.5.1, `react` ve `react-dom` 19.3.1, `tailwindcss` 4.3.5; `package-lock.json` depodadır; `npm install <paket>` yeni paketi tam sürümle kaydeder.
- [ ] AC-4 — `npm run verify` sırasıyla tip kontrolü, lint, biçim denetimi ve üretim derlemesini çalıştırır; hepsi yeşilken 0 ile çıkar. Bu, Windows'ta temiz bir klonda (git'in satır sonu dönüştürmesi açıkken) de geçerlidir.
- [ ] AC-5 — `npm run verify:fast` yalnız tip kontrolü, lint ve biçim denetimini çalıştırır (derlemeyi çalıştırmaz); hepsi yeşilken 0 ile çıkar.
- [ ] AC-6 — Kaynağa bir tip hatası (örn. örtük `any`) eklenince `npm run verify` sıfır olmayan kodla çıkar ve sonraki adımlar çalışmaz.
- [ ] AC-7 — Kaynağa bir lint ihlali eklenince ve ayrı olarak biçimi bozuk bir dosya eklenince `npm run verify` her iki durumda sıfır olmayan kodla çıkar.
- [ ] AC-8 — Derlemeyi bozan bir değişiklikte `npm run verify` sıfır olmayan kodla çıkar.
- [ ] AC-9 — Kullanılan TypeScript sürümü `package.json`'da tam sürümle sabit ve [architecture.md](../../docs/architecture.md) Stack and versions tablosunda yazılı.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
