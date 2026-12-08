# Spec 0003 — Yayımlanmış yazının ilk sayfası

Status: In progress
Mode: lite
Plan: specs/plans/0003-plan.md
Sensitive area: SA-2
Self-check: done

Backlog: B-12 (P-1 — Yürüyen iskelet)

## Intent

Ziyaretçi, yayımlanmış bir blog yazısının adresine gidince yazının başlığını ve yayın tarihini görür; yayımlanmamış bir yazının adresine gidince, hiç var olmayan bir adresle aynı "bulunamadı" sayfasını görür ve yazının varlığını öğrenemez. Bu, sayfadan modüle ve veritabanına kadar bütün katmanlardan geçen ilk dilimdir; taslak gizliliği (SA-2) ilk kez burada gerçek bir sayfada korunur. Bilerek yapılmayanlar: blog ve haber listeleri, haber detay sayfası, yazının özeti ve gövdesi, tasarım (P-2, P-6, P-8), sayfa önbelleği ve yayımlamada önbellek yenileme (P-8).

## Requirements

- R-1 — Bir blog yazısı ziyaretçiye ancak durumu Yayında ya da Zamanlanmış olduğunda ve yayın tarihi dolu ve şimdiden ileride olmadığında görünür (BR-1, BR-2, INV-5).
- R-2 — Görünmeyen her yazının adresi — taslak, yayın tarihi gelmemiş zamanlanmış, yayın tarihi boş ya da ileride olan, hiç var olmayan, ya da aynı slug'a sahip yalnız bir haber — aynı "bulunamadı" yanıtını verir; yanıt, yazının var olup olmadığını ya da başlığını ele vermez.
- R-3 — Zamanlanmış bir yazı, yayın tarihi geldiği andan itibaren kimse bir şey yapmadan görünür.
- R-4 — Yayından kaldırılan ya da silinen bir yazı, bir sonraki istekte görünmez olur; bu işte sayfa önbelleğe alınmaz.
- R-5 — Görünen yazının sayfasında başlığı ve yayın tarihi gösterilir; tarih Türkçe ve İstanbul saatine göre biçimlendirilir.
- R-6 — Veritabanına ulaşılamazsa ziyaretçi genel bir hata sayfası görür; sayfa bağlantı bilgisi ya da teknik ayrıntı içermez.
- R-7 — Geliştirme sunucusu ve derleme proje belgelerini (`AGENTS.md`) değiştirmez.

## User experience

- Adres: `/blog/<slug>`. Tasarım bağlantısı yok (görsel düzen P-2/P-8); bu işte düz HTML.
- **Başarılı:** sayfa başlığı (`<title>`) ve tek `h1` yazının başlığı; altında yayın tarihi, örn. `07 Ara 2026` (`<time datetime="…">` ile, makine tarafından okunabilir UTC değeriyle).
- **Bulunamadı:** Next.js'in varsayılan 404 sayfası, HTTP 404; görünmeyen bir yazı için de, hiç olmayan bir slug için de aynı.
- **Hata:** veritabanına ulaşılamazsa Next.js'in genel hata sayfası, HTTP 500; ayrıntı yalnız sunucu günlüğünde.
- **Yükleniyor / boş / yetkisiz:** yok — sayfa sunucuda tek seferde oluşur; boş liste ve giriş bu sayfada yok.
- Erişilebilirlik: `lang="tr"` (kök düzen), tek `h1`, tarih `<time>` öğesinde.

## Constraints and out of scope

- Netleştirme kararları (2026-12-08, Abdulbaki Imsal): görünürlük R-1'deki gibi; görünmeyen yazı var olmayanla aynı 404; bu işte önbellek yok, her istek veritabanından; sayfada başlık + yayın tarihi; uçtan uca testler üç yolculuk (yayımlanmış görünür, taslak 404, zamanı gelmemiş zamanlanmış 404) — "zamanı gelince görünür" sabit saatli entegrasyon testinde; `next dev`'in `AGENTS.md`'ye eklediği bloklar `next.config.ts`'te kapatılır.
- Ziyaretçi sayfaları içeriğe yalnız `content` modülünün ziyaretçiye açık, yalnız görünür içerik döndüren girişinden erişir ([architecture.md](../../docs/architecture.md), FD-1). FD-1'in araçla denetimi B-13'te.
- "Şimdi", içerik kurallarına dışarıdan verilir ([conventions.md](../../docs/conventions.md), Data rules); testler sabit an kullanır.
- Kapsam dışı: listeler, haber sayfası, özet/gövde, kategori/yazar, önizleme bağlantısı, site haritası, tasarım, önbellek, CI (B-14), mimari sınır aracı (B-13). B-24'ün iki noktası (`server-only`'nin yeri, örnek veri fonksiyonunun dışa açıldığı giriş) bu işin planında çözülür.
- Kapsam dışı: yanıt süresi farkından yazının varlığını çıkarma (zamanlama yan kanalı). Var olan ve olmayan slug için sorgu aynıdır; fark ihmal edilebilir sayılır ve ölçülmez.
- Girdi sınırı ([security.md](../../docs/security.md), Input and output): adresteki slug, veritabanına gitmeden önce INV-3 biçimine göre doğrulanır; slug en fazla 200 karakterdir.

## Acceptance criteria

- [ ] AC-1 — Durumu Yayında, türü Blog ve yayın tarihi geçmişte olan bir yazının `/blog/<slug>` adresi HTTP 200 döner; `<title>` ve tek `h1` yazının başlığıdır; yayın tarihi İstanbul saatine göre `GG Aaa YYYY` biçiminde gösterilir (örn. `2026-12-06T22:30:00Z` → `07 Ara 2026`).
- [ ] AC-2 — Durumu Taslak olan bir yazının adresi HTTP 404 döner; sayfa, hiç var olmayan bir slug'ın 404 sayfasıyla aynı başlık ve metni gösterir ve yazının başlığını içermez.
- [ ] AC-3 — Durumu Zamanlanmış ve yayın tarihi gelecekte olan bir yazının adresi AC-2'deki gibi 404 döner.
- [ ] AC-4 — Durumu Zamanlanmış bir yazı, yayın tarihinden bir milisaniye önceki "şimdi" ile görünmez, yayın tarihine eşit "şimdi" ile görünür (sabit saatli entegrasyon testi).
- [ ] AC-5 — Durumu Yayında olduğu hâlde yayın tarihi boş ya da gelecekte olan bir yazı görünmez (INV-1'e aykırı veriye karşı savunma).
- [ ] AC-6 — Aynı slug'a sahip yalnız bir Haber varsa `/blog/<slug>` 404 döner.
- [ ] AC-7 — Görünen bir yazının durumu Taslak'a çekilir ya da yazı silinirse, bir sonraki istekte adresi 404 döner; `/blog/[slug]` yolu derleme çıktısında dinamik (önbelleksiz) olarak işaretlidir.
- [ ] AC-8 — Veritabanına ulaşılamazken `/blog/<slug>` HTTP 500 döner; yanıt gövdesi bağlantı adresi, kullanıcı adı, sunucu adı ya da hata yığını içermez.
- [ ] AC-9 — `npm run verify` hızlı adımlardan sonra bir birim testi adımı ve derlemeden sonra bir uçtan uca adımı çalıştırır; uçtan uca adımı üç yolculuğu (yayımlanmış görünür, taslak 404, zamanı gelmemiş zamanlanmış 404) 3 dakikanın altında tamamlar; kendi geçici veritabanını ve kendi bilinen verisini kullanır, geliştiricinin yerel veritabanına dokunmaz; arkasında süreç ya da kapsayıcı bırakmaz.
- [ ] AC-10 — `npm run dev` ve `npm run build` çalıştıktan sonra `AGENTS.md` değişmemiştir.
- [ ] AC-11 — Slug'ı INV-3 biçimine uymayan bir adres (büyük harf, boşluk, alt çizgi, Türkçe harf, 200 karakterden uzun) AC-2'deki gibi 404 döner ve veritabanına sorgu gönderilmez.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
