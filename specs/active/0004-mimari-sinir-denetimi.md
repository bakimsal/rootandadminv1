# Spec 0004 — Mimari sınırların otomatik denetimi

Status: In progress
Mode: lite
Plan: specs/plans/0004-plan.md
Sensitive area: none
Self-check: done

Backlog: B-13 (P-1 — Yürüyen iskelet)

## Intent

[architecture.md](../../docs/architecture.md)'deki yasak bağımlılıklar (FD-1…FD-4) bugün yalnız incelemede, gözle denetleniyor. Bu iş onları doğrulama komutunun bir adımı yapar: bir geliştirici (ya da bir yapay zekâ oturumu) yasak bir içe aktarma yazdığında `npm run verify` hangi kuralın, hangi dosyada çiğnendiğini söyleyerek kırmızıya döner. Böylece taslak gizliliğinin (FD-1 → INV-5) ve veritabanı erişiminin sınırları kod büyüdükçe kendiliğinden korunur. Bilerek yapılmayanlar: çalışma zamanı davranışı değişmez; döngüsel bağımlılık, kullanılmayan dosya gibi genel kod kalitesi kuralları bu işte eklenmez.

## Requirements

- R-1 — Doğrulama komutu (ve hızlı doğrulama komutu) FD-1…FD-4'ü her çalıştırmada denetler; bugünkü kod bu denetimden geçer.
- R-2 — Bir kural çiğnendiğinde doğrulama komutu sıfır olmayan kodla durur; mesaj Türkçedir, kuralın numarasını (FD-n), içe aktaran ve içe aktarılan dosyayı söyler.
- R-3 — FD-1: ziyaretçi sayfaları (`app/(site)/`) modüllere yalnız modüllerin ziyaretçi girişleri (`src/modules/<modül>/public.ts`) üzerinden erişir.
- R-4 — FD-2: Prisma istemcisi ve sürücüsü yalnız veritabanı altyapı modülünden (`src/modules/db/`) içe aktarılır; diğer her yer veritabanına bu modülün girişi üzerinden erişir.
- R-5 — FD-3: bir modül başka bir modülün yalnız genel girişini (`index.ts`) içe aktarır.
- R-6 — FD-4: tarayıcıda çalışan dosyalar modülleri içe aktarmaz; modüllerin ziyaretçi girişleri `server-only` içe aktarır.

## User experience

none — no user interface (geliştirici araçları; çıktı terminal mesajı).

## Constraints and out of scope

- Araç: dependency-cruiser ([architecture.md](../../docs/architecture.md), Stack and versions, B-13'te sabitlenir). Adım hızlı doğrulamaya da girer ([testing.md](../../docs/testing.md)).
- Modül dışındaki araçlar ve testler (`prisma/`, `test/`, `e2e/`) FD-1 ve FD-3'ün kapsamında değildir; FD-2 gereği onlar da veritabanına yalnız `src/modules/db` girişi üzerinden erişir.
- Kapsam dışı: döngüsel bağımlılık ve "yetim" dosya kuralları, yönetim paneli (`app/(admin)/`) için ayrı kurallar (P-3'te panel gelince), `"use client"` dosyalarının çalışma zamanı denetimi.

**Varsayımlar** (lite mod, hassas alan dışı; her biri öneridir):

- A-1 — Hassas alan: yok. Çalışma zamanı kodu değişmiyor; FD-1 INV-5'i koruyan bir sınır olsa da bu iş yalnız denetimi ekliyor ve her kural zaten bilerek çiğnenerek kanıtlanacak (AC-2…AC-6).
- A-2 — FD-1'deki "yazan fonksiyonlar" ayrımını araç yapamaz (okuma/yazma fonksiyon düzeyinde). Öneri: kural dosya düzeyinde yazılsın — ziyaretçi sayfaları her modülün yalnız `public.ts` dosyasını içe aktarabilir; ziyaretçiye açık okumalar oraya konur. FD-1'in metni architecture.md'de buna göre güncellenir.
- A-3 — Araç bir dosyanın içindeki `"use client"` yazısını göremez. Öneri: tarayıcıda çalışan her dosya `*.client.ts` / `*.client.tsx` adını taşır; küçük bir denetim betiği `"use client"` ile başlayıp bu adı taşımayan dosyada doğrulamayı düşürür ve araç `*.client.*` dosyalarının `src/modules/`'u içe aktarmasını yasaklar. Bugün böyle dosya yok. Seçenek: adlandırma kuralı yerine FD-4'ün bu yarısını yalnız `server-only` ve derlemeye bırakmak (daha az kural, ama `server-only` içe aktarmayan modül dosyaları korunmaz).
- A-5 — Kuralların kendisi örnek dosyalı otomatik testlerle korunur (öz-denetim G-1, Abdulbaki Imsal, 2026-12-08): her FD için en az bir ihlal ve bir izinli örnek, birim adımında her doğrulamada çalışır; araç ayarları gevşerse bu testler kırmızıya döner. Örnek yolların Windows'ta da eşleştiği bu testlerle görülür.
- A-4 — FD-2 bugünkü metninden ("yalnız `src/modules/*/` altından") daha dar yazılır: yalnız `src/modules/db/`. Öneri: bugünkü kod buna zaten uyuyor ve tek giriş noktası FD-3 ile birlikte daha anlaşılır.

## Acceptance criteria

- [ ] AC-1 — `npm run verify:fast` ve `npm run verify`, biçim denetiminden sonra ve birim testlerinden önce bir mimari sınır adımı çalıştırır; bugünkü kodda bu adım 0 ile çıkar ve iki komut da yeşildir.
- [ ] AC-2 — `app/(site)/` altındaki bir dosya `src/modules/` altında `public.ts` olmayan bir dosyayı (örn. `content/visibility.ts` ya da `db/index.ts`) içe aktarırsa adım sıfır olmayan kodla durur ve mesaj FD-1'i, iki dosyayı adıyla söyler.
- [ ] AC-3 — `src/modules/db/` dışındaki bir dosya (`app/`, `src/lib/`, başka bir modül, `prisma/`, `test/`, `e2e/`) `@prisma/client`'ı, `@prisma/adapter-pg`'yi ya da üretilen Prisma istemcisini içe aktarırsa adım FD-2 mesajıyla durur.
- [ ] AC-4 — Bir modül başka bir modülün `index.ts` dışındaki bir dosyasını içe aktarırsa adım FD-3 mesajıyla durur; aynı modül içindeki içe aktarmalar serbesttir.
- [ ] AC-5 — Adı `*.client.ts(x)` olan bir dosya `src/modules/` altından bir şey içe aktarırsa adım FD-4 mesajıyla durur; `"use client"` ile başlayıp bu adı taşımayan bir dosya varsa doğrulama, dosyanın adını ve beklenen adı söyleyen bir mesajla durur.
- [ ] AC-6 — `src/modules/<modül>/public.ts` dosyalarından biri `server-only`'yi içe aktarmazsa adım FD-4 mesajıyla durur.
- [ ] AC-7 — Kural mesajları Türkçedir ve architecture.md'deki kural numarasıyla başlar (`FD-1 — …`).
- [ ] AC-8 — architecture.md'deki FD-1 ve FD-2 metinleri A-2 ve A-4'e göre, testing.md'deki adım gerçek komutuyla güncellenmiştir; architecture.md'deki sürüm tablosunda dependency-cruiser'ın sürümü yazılıdır.
- [ ] AC-9 — Her FD kuralı için en az bir ihlal içeren ve bir izinli örnek dosya kümesi, birim testi adımında mimari sınır aracıyla denetlenir: ihlal örnekleri ilgili FD mesajını üretir, izinli örnekler hiç ihlal üretmez. Araç ayarlarından bir kural silinirse ya da yolu bozulursa bu testlerden en az biri kırmızıya döner.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
