# Spec 0006 — Tasarım temelleri

Status: In progress
Mode: lite
Plan: specs/plans/0006-plan.md
Sensitive area: none
Self-check: done

Backlog: B-30 (P-2 — Tasarım sistemi)

## Intent

Figma'daki görsel dil (renkler, yazı tipleri, boşluklar, köşeler) bugün kodda yok; site tarayıcının varsayılan görünümüyle açılıyor. Bu iş o dili kodda tek bir kaynağa taşır: değerler Figma'dakiyle aynıdır, sonraki bütün bileşenler ve ekranlar yalnız bu kaynağı kullanır ve biri ham bir renk kodu yazarsa doğrulama durur. Ayrıca geliştiricinin bileşenleri tek yerde görebileceği, yalnız geliştirmede açılan bir bileşen sayfası kurulur; P-2'nin sonraki paketleri bileşenlerini buraya ekler. Bilerek yapılmayanlar: bileşenlerin kendisi (B-31…B-34), açık tema, ekranlar.

## Requirements

- R-1 — Renk, yazı stili, boşluk ve köşe değerlerinin kodda tek bir kaynağı vardır ve değerleri Figma dosyasının "Design System" sayfasındakilerle aynıdır.
- R-2 — Sitenin her sayfası temel görünümü kullanır: Figma'daki ana arka plan ve birincil metin rengi, gövde yazı tipi ve gövde yazı stili.
- R-3 — Yazı tipleri sitenin kendisinden sunulur; ziyaretçinin tarayıcısı bir yazı tipi servisine istek göndermez. Türkçe harfler aynı yazı tipiyle çizilir.
- R-4 — Bileşen sayfası temelleri gösterir: her renk adı ve değeriyle, her yazı stili Türkçe örnek metinle, boşluk ve köşe ölçeği.
- R-5 — Bileşen sayfası yalnız geliştirme ortamında ve testlerde açılır; canlıda ve ön izlemede yokmuş gibi davranır.
- R-6 — Uygulama kodunda, değerlerin tanımlandığı kaynak dışında, ham bir renk değeri yazılamaz; yazılırsa doğrulama dosyayı ve satırı söyleyerek durur.
- R-7 — Bileşen sayfası otomatik erişilebilirlik denetiminden hatasız geçer.

## User experience

- Ziyaretçi: bugünkü blog yazısı sayfası Figma'nın koyu temel görünümüyle açılır (arka plan, metin rengi, yazı tipi); düzen ve içerik değişmez (ekranlar P-8'de).
- Geliştirici: bileşen sayfası tek durumludur (veri yok, yükleniyor/hata yok); başlıklar sırayla (Renkler, Tipografi, Boşluk ve köşeler), Türkçe metinlerle. Canlıda adres 404 verir.
- Tasarım kaynağı: Figma `eJ6XcbR6YJzbzIbxjsI79S`, "Design System" → "01 · Temeller" (renkler 7:8691, tipografi 7:8799, boşluk ve köşeler 7:8863).
- Erişilebilirlik: sayfa dili Türkçe, başlık sırası atlanmaz, metin/arka plan kontrastı WCAG 2.1 AA.

## Constraints and out of scope

- Tek tema: Figma yalnız koyu tema içeriyor.
- Kapsam dışı: Düğme, form alanı ve diğer bileşenler (B-31…B-34), ekran düzenleri, açık tema, ikon kütüphanesi (B-31), yazı tipi lisansı dışında yeni bir görsel varlık.

**Varsayımlar** (lite mod, hassas alan dışı; her biri öneridir):

- A-1 — Hassas alan: yok. Ziyaretçi sayfasının yalnız görünümü değişir; veri ve görünürlük kuralı değişmez.
- A-2 — Değerlerin kaynağı Figma değişkenleridir (2026-12-09 okunan: 16 renk — `bg/*`, `text/*`, `accent/*`, `border/*`, `status/*`, `text/on-accent` —; 9 yazı stili — Display, H1–H4, Body Large, Body, Small (Inter), Caption (JetBrains Mono)). Boşluk ve köşe için Figma'da değişken yoksa "Boşluk ve köşeler" panosundaki ölçek kullanılır. Figma'dan alınan değerler depoda bir dışa aktarım dosyası olarak durur; test kodu bu dosyayla karşılaştırır. Figma değişince dosya yeniden alınır (adımı conventions.md'ye yazılır).
- A-3 — Adı ve CSS değişkenleri Figma'daki adlardan türetilir (`bg/base` → `bg-base` gibi), böylece Figma ile kod arasında çeviri tablosu gerekmez.
- A-4 — Bileşen sayfasının adresi `/gelistirme/bilesenler`; açık olup olmadığı derleme türüne değil açık bir ayara bağlıdır (geliştirme ve uçtan uca testlerde açık, Vercel'de hiç tanımlı değil), böylece testler canlıdaki 404'ü de görebilir.
- A-5 — Figma'nın kendi renk eşleşmelerinden biri AA kontrastını sağlamazsa (örn. `text/muted` koyu zemin üzerinde) renk sessizce değiştirilmez: bulgu plana yazılır ve tasarım kararı geliştiriciye sorulur; bileşen sayfasında o renk metin olarak değil yalnız örnek kutu olarak gösterilir.
- A-6 — Ekran görüntüsü karşılaştırması elle yapılır ve plana yazılır (P-2 kararı, implementation-plan.md).
- A-7 — Caption stilindeki `letterSpacing: 8` yüzde olarak okunur (0,08em; 12 px yazıda 8 px aralık tasarımla uyuşmaz). PLAN birimi Figma'dan kesinleştirir; farklı çıkarsa dışa aktarım ona göre yazılır (öz-denetim G-2, Abdulbaki Imsal, 2026-12-09).

Öz-denetimle eklenen (G-1, Abdulbaki Imsal, 2026-12-09): `text/muted` (#6b7280) `bg/base` (#0a0e14) üzerinde 3,98:1 kontrast verir (AA normal metin 4,5:1); bu iş rengi değiştirmez (A-5), karar B-31'den önce verilir ([B-35](../backlog.md)).

## Acceptance criteria

- [ ] AC-1 — Kodda renk, yazı stili, boşluk ve köşe değerlerinin tek bir tanım yeri vardır; bir test bu değerleri depodaki Figma dışa aktarımıyla tek tek karşılaştırır (Figma'daki bütün renkler — 2026-12-09'da 16 —, 9 yazı stili: aile, kalınlık, boyut, satır yüksekliği, harf aralığı; boşluk ve köşe ölçeği). Bir değer değişirse test kırmızı olur.
- [ ] AC-2 — Blog yazısı sayfasında `body` arka planı `bg/base`, metin rengi `text/primary`, yazı tipi Inter ve gövde stili Body'dir (uçtan uca test, hesaplanmış stiller).
- [ ] AC-3 — Blog yazısı sayfası ve bileşen sayfası yüklenirken hiçbir istek harici bir yazı tipi alan adına (örn. `fonts.googleapis.com`, `fonts.gstatic.com`) gitmez; yazı tipi dosyaları sitenin kendi adresinden gelir ve Türkçe harfleri kapsayan alt kümeyi içerir.
- [ ] AC-4 — Bileşen sayfası açıkken `/gelistirme/bilesenler` 200 döner ve her rengi adıyla ve değeriyle, her yazı stilini Türkçe örnek metinle ("Ağ güvenliği, şifreleme ve İstanbul" gibi ğ, ş, ı, İ içeren), boşluk ve köşe ölçeğini gösterir.
- [ ] AC-5 — Bileşen sayfası kapalıyken (canlı ve ön izlemedeki gibi) `/gelistirme/bilesenler` sitenin bulunamayan bir içeriğiyle (geçersiz bir blog adresi) aynı 404'ü verir — durum, başlık ve gövde aynı — ve sayfanın hiçbir içeriği dönmez (A-2'ye göre; plan Amendments).
- [ ] AC-6 — `app/` ve `src/` altında, değerlerin tanımlandığı kaynak dışında, ham bir renk değeri (`#…`, `rgb(…)`, `hsl(…)`, `oklch(…)` ya da Tailwind'de `[#…]` gibi keyfi bir renk) yazılırsa doğrulama Türkçe bir mesajla, dosya ve satırı söyleyerek kırmızıya döner; bugünkü kodda bu denetim yeşildir.
- [ ] AC-7 — Bileşen sayfası otomatik erişilebilirlik denetiminden (WCAG 2.1 A ve AA kuralları) hatasız geçer; denetim doğrulama komutunun içindedir.
- [ ] AC-8 — Bileşen sayfasının ekran görüntüsü Figma'daki "01 · Temeller" panosunun renkler, tipografi ve boşluk-köşe bölümleriyle karşılaştırılmış, farklar ve kararları plana yazılmıştır.
- [ ] AC-9 — Belgeler güncel: architecture.md (tasarım değerlerinin yeri, bileşen sayfası, yeni bağımlılıklar ve sürümleri), conventions.md (ham renk yasağı, adlandırma, Figma'dan yeniden alma adımı), testing.md (renk denetimi ve erişilebilirlik adımları).

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
