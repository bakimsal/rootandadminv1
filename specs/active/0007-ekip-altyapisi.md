# Spec 0007 — Ekip altyapısı (T-0)

Status: In progress
Mode: lite
Plan: specs/plans/0007-plan.md
Sensitive area: SA-1, SA-2
Self-check: done

Backlog: B-37 (ortak, [ekip-plani.md](../../docs/ekip-plani.md) bölüm 5)

## Intent

Baki ve Buğra bundan sonra aynı anda kod yazacak. Bugün ikisinin de değiştirmek zorunda kalacağı ortak dosyalar var (tek veritabanı şeması, tek bileşen sayfası) ve birinin yanlışlıkla diğerinin dosyasına dokunmasını durduran bir şey yok. Bu iş ortak dosyaları sahiplerine böler, iki kişinin birbirinden beklediği parçaların taslağını önceden açar ve şerit dışı bir değişikliği otomatik olarak durdurur. Bilerek yapılmayanlar: hiçbir özellik gelmez, ziyaretçinin gördüğü hiçbir şey değişmez, veritabanı değişmez; taslakların içini sahipleri kendi paketlerinde doldurur.

## Requirements

- R-1 — Depodaki her dosyanın bir sahibi vardır: Şerit A (Baki), Şerit B (Buğra), ikisi (belgeler) ya da ortak (dondurulmuş). Sahiplik tek bir yerde yazılıdır.
- R-2 — Bir şeridin dalında diğer şeridin ya da ortak bir dosya değişirse doğrulama durur ve dosyayı, sahibini ve ne yapılacağını söyler.
- R-3 — Veri modeli modül başına ayrı dosyadadır; veritabanı aynı kalır.
- R-4 — Bileşen sayfası bölüm başına ayrı dosyadadır; yeni bir bölümü doldurmak için ortak bir dosyaya dokunmak gerekmez.
- R-5 — Şeritlerin birbirinden beklediği her parça (K-4…K-11, K-13) kararlaştırılmış adı ve biçimiyle vardır; içi güvenli bir taslaktır.
- R-6 — Panel, giriş sistemi gelene kadar her ortamda herkese kapalıdır; bunu açan bir ayar ya da geliştirici kısayolu yoktur.
- R-7 — Görünürlük kuralının (BR-1, BR-2, INV-5) tek yeri Şerit A'dadır; Şerit B yeni ziyaretçi sorgularını kuralı kopyalamadan yazabilir. Bugünkü davranış aynı kalır.
- R-8 — Yeni bir test dosyası eklemek için ortak yapılandırmaya dokunmak gerekmez.

## User experience

- Ziyaretçi: değişiklik yok.
- `/yonetim`: panel içeriği hiç gösterilmez, `/yonetim/giris`'e yönlenir. Giriş ekranı B-39'da geleceği için bu adres o zamana kadar 404 verir.
- Geliştirici: bileşen sayfasında altı bölüm sırayla görünür; dolu olmayanlar "Henüz yok" yazar. Şerit denetiminin mesajları Türkçedir.

## Constraints and out of scope

- Kapsam dışı: taslakların gerçek içeriği (B-31…B-54), panel yerleşimi (B-33), giriş (B-38, B-39).
- `main`'de onay sayısını 1 yapmak bu spec'in ölçütü değildir: Buğra GitHub davetini kabul ettikten ve bu iş birleştikten sonra ayrı bir ayar olarak yapılır; o ana kadar açılırsa hiçbir PR birleştirilemez.
- Şerit denetimi kod dosyalarındaki çakışmayı önler. İki şeride de açık belgelerde metin çakışması olabilir; ayrı bölümler bunu azaltır.

**Kararlar** (Abdulbaki Imsal, 2026-12-22; hassas alan soruları spec'ten önce soruldu):

- D-1 — Görünürlük koşulu `visibility.ts`'ten yeniden kullanılabilir bir parça olarak dışa açılır; Şerit B'ye testlerden de çağrılabilen kendi sorgu dosyası açılır (`public.ts` testlerden çağrılamaz, B-24).
- D-2 — Panel kapalı kalır, geçici geçiş yok; B-33 yerleşimi bileşen sayfasında geliştirir. Ekip planındaki "yerleşimi `/yonetim` sayfasıyla geliştirir" cümlesi düzeltilir.
- D-3 — Her dosyaya sahip atanır, sahipsiz dosya hatadır; backlog ve ortak belgeler iki şeride de açıktır.
- D-4 — Buğra henüz katılmadığı için bu işin spec ve planını yalnız Baki onaylar; incelemeyi ve doğrulamayı ayrı Claude oturumları yapar.
- D-5 — `zod` 4.6.7, `argon2` 0.45.3, `otplib` 13.6.0 (üçü de MIT) şimdiden kurulur.

**Öz-denetimle eklenenler** (öneri, spec onayıyla birlikte): G-1 — unutulan ya da çakışan migration'ı yakalayan test (AC-4); G-2 — `deps/` dalının betikleri değiştirememesi (AC-2).

**Dal adları** (şeridi dal adı belirler):

| Dal | İzin |
|---|---|
| `feature/01xx-…`, `change/01xx-…`, `fix/a-…`, `trivial/a-…` | Şerit A + ikisine açık belgeler |
| `feature/02xx-…`, `change/02xx-…`, `fix/b-…`, `trivial/b-…` | Şerit B + ikisine açık belgeler |
| `deps/…` | yalnız `package-lock.json` ve `package.json`'ın bağımlılık bölümleri (betikler değişirse hata) |
| `chore/ortak-…`, GitHub'ın açtığı `revert-<PR>-…` | bütün dosyalar (ikinizin onayıyla) |
| `feature/0007-ekip-altyapisi` (yalnız bu dal) | bütün dosyalar |
| başka bir ad | hata: doğru ad kalıplarını yazar |

## Acceptance criteria

- [ ] AC-1 — Depodaki izlenen her dosyanın tam bir sahibi vardır; sahipsiz bir dosya eklenirse doğrulama dosyanın adıyla kırmızıya döner.
- [ ] AC-2 — Şerit A dalında Şerit B'nin ya da ortak bir dosya eklenir, değiştirilir, silinir ya da taşınırsa (ve tersi) doğrulama, dosyayı ve sahibini söyleyen Türkçe bir mesajla kırmızıya döner; kendi dosyaları ve ikisine açık belgeler serbesttir. Yukarıdaki dal tablosunun her satırı testle kanıtlıdır.
- [ ] AC-3 — Şerit denetimi CI'da her pull request'te ve yerelde çalışır; `main`'de engel olmaz. Bir dal sahiplik haritasını değiştirerek denetimden kaçamaz: harita `main`'deki hâliyle uygulanır. CI karşılaştıracağı `main`'i bulamazsa sessizce geçmez, kırmızıya döner.
- [ ] AC-4 — Veri modeli modül başına dosyalardadır; yeni model ile eskisi arasında fark yoktur, yeni migration yoktur ve entegrasyon testleri yeşildir. Veri modeli değişip migration'ı unutulursa ya da iki daldan gelen migration'lar modelle uyuşmazsa entegrasyon testleri kırmızıya döner.
- [ ] AC-5 — Bileşen sayfası altı bölümü (temeller, etkileşim, yönetim, panel, site, editör) ayrı dosyalardan sırayla gösterir; temeller bölümünün bugünkü testleri değişmeden geçer ve sayfa erişilebilirlik denetiminden hatasız geçer.
- [ ] AC-6 — K-4…K-11 ve K-13'teki her fonksiyon, tip ve bileşen kararlaştırılan dosyadadır ve kararlaştırılan imzayı taşır; imza değişirse doğrulama kırmızıya döner. Taslaklar veri uydurmaz: boş ya da varsayılan değer döner.
- [ ] AC-7 — `/yonetim` ve altındaki var olan her sayfa, oturum olmadığı sürece panel içeriği göndermeden `/yonetim/giris`'e yönlendirir; bu, geliştirme ayarları açıkken de böyledir (uçtan uca test).
- [ ] AC-8 — Görünürlük koşulu tek yerde tanımlıdır ve Şerit B'nin sorgu dosyasından kullanılabilir; var olan görünürlük testlerinin hepsi değişmeden geçer. Koşulun herhangi bir parçası (tür, durum, yayın tarihi) bozulursa testler kırmızıya döner.
- [ ] AC-9 — Editör taslağının gösterimi yazarın metnindeki HTML'i çalıştırmaz, düz metin olarak gösterir; `icerikMetni` aynı metni verir.
- [ ] AC-10 — Yeni bir klasördeki birim testi yapılandırma değişmeden çalışır; üç paket kuruludur ve yüksek seviyeli açık yoktur; ekip-plani.md, architecture.md, conventions.md, testing.md, git.md ve backlog yeni düzeni ve şerit bölümlerini anlatır.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
