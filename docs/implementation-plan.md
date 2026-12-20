# Implementation plan

The project-level approach lives here; phase scope and exit criteria live in the
[roadmap](roadmap.md). Task status lives in the [backlog](../specs/backlog.md).
This document does not approve a spec, a detailed implementation plan or application code.

## Approach

İlk sürüm, katman katman değil uçtan uca ince dilimlerle kurulur: önce her katmandan geçen bir yürüyen iskelet ve gerçek hâle gelen doğrulama komutu, sonra ortak tasarım sistemi, ardından hassas alanlar (erişim, medya) içerik işlerinden önce. Her aşama modüler monolitin bir ya da iki modülünü ([architecture.md](architecture.md), Modules) ve onların masaüstü + mobil ekranlarını birlikte bitirir; ekranların kaynağı Figma'dır. Her iş paketi başlarken kendi spec'inden ve planından geçer ([process.md](process.md)); bu belge onları onaylamaz.

## Current phase

Phase: P-2

İki kişilik çalışma (2026-12-20): kalan bütün paketlerin şeritlere bölünmesi, dosya sahipliği, sözleşmeler ve takvim [ekip-plani.md](ekip-plani.md)'dedir; aşağıdaki P-2 tablosu kapsamı anlatır, sahibi ve sırası ekip planındadır.

Tasarım sistemi ([roadmap.md](roadmap.md#p-2--tasarım-sistemi)). P-1 2026-12-09'da kapandı (spec 0001–0005; çıkış ölçütleri: `npm run verify` yerelde ve CI'da yeşil, örnek yazı canlıda görünüyor, taslak 404, FD ihlali kırmızı). Kaynak, Figma dosyasının "Design System" sayfasıdır. B-30 temelleri ve bileşen sayfasını kurar; B-31…B-34 onun üstüne bileşenleri ekler ve birbirinden bağımsızdır. Ekranların kendisi, yayın bileşenleri (blog/haber kartı, yazı bilgisi, haber etiketleri) P-6/P-8'de, yazar kartı P-7'de, silme onayı P-4'te, arama 2. sürümde ([B-18](../specs/backlog.md)).

## Work packages

| Backlog | Outcome | Planned check |
|---|---|---|
| B-30 | Temeller: Figma renk, yazı tipi, boşluk ve köşe değişkenleri tek kaynaktan CSS'e; yazı tipleri; yalnız geliştirmede açılan bileşen sayfasının iskeleti; ham renk kodu yasağı | Değişkenlerin Figma ile aynı olduğunu bir test denetler; ham renk kodu `verify`'ı kırmızıya çevirir; bileşen sayfası canlıda 404; bileşen sayfasında axe hatasız |
| B-31 | Etkileşim bileşenleri: Düğme (birincil, ikincil, ikon; bütün durumlar), Form alanı, Etiket/filtre, Simge, Logo | Bileşen sayfasında bütün varyantlar; Figma ile ekran görüntüsü karşılaştırması (elle, plana yazılır); axe hatasız |
| B-32 | Yönetim bileşenleri: İçerik durumu, Bildirim, Anahtar | Aynı |
| B-33 | Panel yerleşimi: kenar çubuğu, üst çubuk, mobil menü | Aynı, masaüstü ve mobil |
| B-34 | Site üst ve alt bilgisi, gezinme bağlantısı (masaüstü ve mobil menü durumları) | Aynı, masaüstü ve mobil |

## Risks and open questions

- **Prisma 7 + Neon + Vercel bağlantı havuzu** — sunucusuz ortamda bağlantı sayısı taşabilir. Öneri: B-14'ün ilk adımı olarak Neon'un havuzlu bağlantı adresi ve Prisma'nın Neon/pg sürücü bağdaştırıcısıyla küçük bir deneme; başarı = ön izlemede ardışık 50 istekte bağlantı hatası olmaması. Sonuç B-14'ün planını ve architecture.md'deki veri erişimi satırını etkiler. — Kapandı (spec 0005, 2026-12-08): `@prisma/adapter-pg` + havuzlu adresle canlıda ve ön izlemede ardışık 50 istekte hata yok; bağdaştırıcı değişmedi.
- **TypeScript 7 uyumu** — 7.0.2'nin Next 16.5.1 ile çalıştığı doğrulanmadı. Öneri: B-10'da Next'in kendi şablonunun getirdiği sürüme sabitlemek ve architecture.md'ye yazmak.
- **Neon uykudan uyanma gecikmesi** — 5 dakika boşta kalan veritabanının ilk yanıtı yavaş olabilir. Öneri: ziyaretçi sayfalarında önbellek bunu örter; P-9'da ölçülür, hedef tutmazsa plan yükseltmesi değerlendirilir.
- **Vercel Hobby ve herkese açık depo** — ortak çalışma ancak depo herkese açıkken mümkün; ticari kullanım başlarsa Pro gerekir ([B-17](../specs/backlog.md)).
- **Editör** — ilk sürümün en büyük tek işi; kütüphane seçimi P-6 başında ([B-15](../specs/backlog.md)).
- **Makine** — Node 26 kurulu değil ve Docker çalışmıyordu (2026-12-08); P-1'in her iş paketi bunları ister. — Kapandı: P-1 boyunca Node 26.14.0 ve Docker çalıştı.
- **Figma ile görsel karşılaştırma** — roadmap P-2 "ekran görüntüsüyle karşılaştırma" istiyor. Karar (Abdulbaki Imsal, 2026-12-09): her pakette Figma ekran görüntüsü ile bileşen sayfasının ekran görüntüsü yan yana karşılaştırılır, farklar plana yazılır; otomatik piksel karşılaştırması yok (Windows ve CI'daki Linux yazı tiplerini farklı çizer, sürekli yanlış alarm).
- **Erişilebilirlik denetimi bağımlılığı** — axe için `@axe-core/playwright` gerekir; sürümü ve lisansı B-30'un planında denetlenir ve ayrıca onaylanır.

## Verification and replanning

P-1, [testing.md](testing.md)'deki doğrulama komutunu gerçek hâle getirir; o zamana kadar bütün adımlar planlanmış durumdadır ve hiçbiri çalıştırılmadı. Bir iş paketi ancak `npm run verify` tam çalıştırmada yeşilken ve kabul ölçütleri kanıtlarına işaret ederken biter. Plan; her aşamanın sonunda, bir denemenin (örn. Prisma + Neon) sonucunda, kapsam değiştiğinde ya da yeni bir bağımlılık eklendiğinde yeniden gözden geçirilir; değişiklik etkilenen iş başlamadan önce onaylı bir farkla yazılır. P-1 bitince bu bölümdeki Current phase ve Work packages P-2'ye göre güncellenir.
