# Implementation plan

The project-level approach lives here; phase scope and exit criteria live in the
[roadmap](roadmap.md). Task status lives in the [backlog](../specs/backlog.md).
This document does not approve a spec, a detailed implementation plan or application code.

## Approach

İlk sürüm, katman katman değil uçtan uca ince dilimlerle kurulur: önce her katmandan geçen bir yürüyen iskelet ve gerçek hâle gelen doğrulama komutu, sonra ortak tasarım sistemi, ardından hassas alanlar (erişim, medya) içerik işlerinden önce. Her aşama modüler monolitin bir ya da iki modülünü ([architecture.md](architecture.md), Modules) ve onların masaüstü + mobil ekranlarını birlikte bitirir; ekranların kaynağı Figma'dır. Her iş paketi başlarken kendi spec'inden ve planından geçer ([process.md](process.md)); bu belge onları onaylamaz.

## Current phase

Phase: P-1

Yürüyen iskelet ([roadmap.md](roadmap.md#p-1--yürüyen-iskelet)). Başlamadan önce makinede Node 26 kurulu ve Docker Desktop açık olmalı ([architecture.md](architecture.md), What this machine needs). B-10 ile başlanır; B-11 ve B-12 dikey dilimi oluşturur; B-13 sınırları denetime bağlar; B-14 dilimi CI'a ve Vercel'e taşır. GitHub'daki herkese açık depoyu geliştirici açar; B-14 ondan önce başlamaz.

## Work packages

| Backlog | Outcome | Planned check |
|---|---|---|
| B-10 | Next.js 16.5.1 iskeleti: TypeScript strict, ESLint, Prettier, Tailwind 4.3.5, `.npmrc` (`save-exact=true`), Node 26 sabit (`engines`, `.nvmrc`), `npm run verify` ve `verify:fast` betikleri | `npm run build` ve `tsc --noEmit` yeşil; `npm run verify:fast` var olan adımlarla yeşil |
| B-11 | Docker Compose ile PostgreSQL 18.7, Prisma 7.10.1, en küçük `Post` modeli (tür, durum, başlık, slug, yayın tarihi), örnek veri (bir yayımlanmış, bir taslak, bir gelecek tarihli zamanlanmış yazı) | Entegrasyon testi örnek yazıları veritabanından okuyor |
| B-12 | `content` modülünde `content/public` girişi (yalnız yayımlanmış ve yayın tarihi gelmiş içerik) ve `/blog/[slug]` sayfası | Birim + entegrasyon testi; uçtan uca duman testi: yayımlanmış yazı görünüyor, taslak ve zamanı gelmemiş yazı 404 |
| B-13 | dependency-cruiser ile FD-1…FD-4 kuralları `npm run verify` içinde | Her kural için bilerek aykırı bir import doğrulama komutunu kırmızıya çeviriyor (geçici kopyada), sonra geri alınıyor |
| B-14 | GitHub Actions CI (`npm ci` + `npm run verify`, PostgreSQL servisiyle), Vercel projesi, Neon canlı veritabanı ve ön izleme dalı, ortam değişkenleri | Pull request'te CI yeşil; ön izleme adresinde örnek yazı görünüyor; `main`'e birleştirince canlı adreste görünüyor |

## Risks and open questions

- **Prisma 7 + Neon + Vercel bağlantı havuzu** — sunucusuz ortamda bağlantı sayısı taşabilir. Öneri: B-14'ün ilk adımı olarak Neon'un havuzlu bağlantı adresi ve Prisma'nın Neon/pg sürücü bağdaştırıcısıyla küçük bir deneme; başarı = ön izlemede ardışık 50 istekte bağlantı hatası olmaması. Sonuç B-14'ün planını ve architecture.md'deki veri erişimi satırını etkiler. — Kapandı (spec 0005, 2026-12-08): `@prisma/adapter-pg` + havuzlu adresle canlıda ve ön izlemede ardışık 50 istekte hata yok; bağdaştırıcı değişmedi.
- **TypeScript 7 uyumu** — 7.0.2'nin Next 16.5.1 ile çalıştığı doğrulanmadı. Öneri: B-10'da Next'in kendi şablonunun getirdiği sürüme sabitlemek ve architecture.md'ye yazmak.
- **Neon uykudan uyanma gecikmesi** — 5 dakika boşta kalan veritabanının ilk yanıtı yavaş olabilir. Öneri: ziyaretçi sayfalarında önbellek bunu örter; P-9'da ölçülür, hedef tutmazsa plan yükseltmesi değerlendirilir.
- **Vercel Hobby ve herkese açık depo** — ortak çalışma ancak depo herkese açıkken mümkün; ticari kullanım başlarsa Pro gerekir ([B-17](../specs/backlog.md)).
- **Editör** — ilk sürümün en büyük tek işi; kütüphane seçimi P-6 başında ([B-15](../specs/backlog.md)).
- **Makine** — Node 26 kurulu değil ve Docker çalışmıyordu (2026-12-08); P-1'in her iş paketi bunları ister.

## Verification and replanning

P-1, [testing.md](testing.md)'deki doğrulama komutunu gerçek hâle getirir; o zamana kadar bütün adımlar planlanmış durumdadır ve hiçbiri çalıştırılmadı. Bir iş paketi ancak `npm run verify` tam çalıştırmada yeşilken ve kabul ölçütleri kanıtlarına işaret ederken biter. Plan; her aşamanın sonunda, bir denemenin (örn. Prisma + Neon) sonucunda, kapsam değiştiğinde ya da yeni bir bağımlılık eklendiğinde yeniden gözden geçirilir; değişiklik etkilenen iş başlamadan önce onaylı bir farkla yazılır. P-1 bitince bu bölümdeki Current phase ve Work packages P-2'ye göre güncellenir.
