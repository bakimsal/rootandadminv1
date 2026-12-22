# Spec 0100 — Etkileşim bileşenleri

Status: In progress
Mode: lite
Plan: specs/plans/0100-plan.md
Sensitive area: none
Self-check: done

Backlog: B-31 (P-2 — Tasarım sistemi, Şerit A); B-35 ve B-36 da bu işte kapanır

## Intent

Sitenin ve yönetim panelinin her ekranı aynı düğmeyi, form alanını, etiketi, simgeyi ve logoyu kullanacak; bunların hiçbiri bugün kodda yok. Bu iş onları bir kez, Figma'daki görünüm ve durumlarıyla yazar; böylece Baki ve Buğra ekranları hazır parçalardan kurar ve ekranlar birbirine benzer. Klavye ve ekran okuyucu kullanan ziyaretçi de parçaların hepsini kullanabilir. Bilerek yapılmayanlar: ekranlar, menüler, form gönderme ve doğrulama kuralları, Buğra'nın bileşenleri (B-32, B-34).

## Requirements

- R-1 — **Düğme**: dört tür (birincil, ikincil, yalın, tehlike), üç boyut (32, 40, 48 px), isteğe bağlı sol ve sağ simge. Aynı görünüm bir sayfaya giden bağlantıda da kullanılabilir.
- R-2 — **İkon düğmesi**: yalnız simgeden oluşan düğme; erişilebilir adı zorunludur.
- R-3 — **Form alanı**: beş tür (metin, çok satırlı, arama, seçim listesi, onay kutusu); etiket, isteğe bağlı yardım metni ve hata metni. Etiket ekranda gizlenebilir ama ekran okuyucuya her zaman verilir.
- R-4 — **Etiket ve filtre**: içeriği tanımlayan kategori etiketi (tıklanmaz) ve seçilebilen filtre (seçili / seçili değil).
- R-5 — **Simge**: ekranlarda geçen bütün simgeler tek yerden, adıyla ve istenen boyutta kullanılır; bilinmeyen ad derlemede hata verir.
- R-6 — **Logo**: yatay (işaret ve ad) ve simge biçimi.
- R-7 — Bileşenlerin tamamı bileşen sayfasının "Etkileşim bileşenleri" bölümünde, tür ve durumlarıyla görünür.
- R-8 — Soluk metin rengi (`text/muted`) Figma'daki yeni değerdir (`#848a98`, B-35); bileşenlerin ihtiyaç duyduğu ve Figma'da adı olmayan üç renk adlandırılır (D-2).
- R-9 — Ham renk yasağının bilinen iki açığı kapanır (B-36).

## User experience

Tasarım: Figma "Design System" — Düğme `7:10648`, Form alanı `7:11038`, Etiket `7:11102`, Logo `7:11100`, Simge `7:11110`, duyarlı durumlar `41:18380`, kurallar `7:8925`.

| Bileşen | Durumlar |
|---|---|
| Düğme, ikon düğmesi | varsayılan, üzerine gelme, basılı, devre dışı, klavye odağı |
| Form alanı | varsayılan, üzerine gelme, odak, hata, devre dışı; onay kutusunda ayrıca işaretli / işaretsiz |
| Filtre | seçili değil, seçili, üzerine gelme, basılı, klavye odağı |
| Kategori etiketi, simge, logo | tek durum |

- Klavye odağı: 2 px camgöbeği halka, 2 px dış boşluk. Metin alanlarında bunun yerine camgöbeği kenarlık ve hafif ışık. Fareyle tıklamada düğmede halka çıkmaz.
- Hata hem renkle hem metinle anlatılır; ekran okuyucu alanla birlikte hatayı da okur.
- Devre dışı öğe tıklanmaz ve klavyeyle gezilmez.
- Boş, yükleniyor, başarılı ve yetkisiz hâller yok: bu parçalar veri okumaz. "Gönderiliyor" görünümü D-6.

## Constraints and out of scope

- Kararlar (Figma ile farklar ve boşluklar; spec onayıyla kabul edilir):
  - **D-1 — Tehlike düğmesinin yazısı.** Figma'daki açık yazı kırmızı üzerinde 3,04:1, üzerine gelince 2,23:1; sınır 4,5:1. Karar: varsayılan ve üzerine gelmede koyu yazı (5,14:1 ve 6,99:1), basılıda açık yazı (5,23:1). Kırmızının kendisi değişmez.
  - **D-2 — Adsız üç renk.** Basılı ve üzerine gelme renkleri Figma'da değişkene bağlı değil. Karar: `accent/pressed` `#0891b2`, `status/danger-hover` `#f87171`, `status/danger-pressed` `#b91c1c` adlarıyla eklenir. D-1 ve D-2 Figma'da da aynı işte güncellenir.
  - **D-3 — Simge sayısı.** Figma'daki sette 21 simge var, ekranlarda bunların dışında 20 simge daha geçiyor. Karar: 41'inin hepsi şimdi eklenir; yoksa Buğra her yeni simge için Baki'yi bekler. Liste: search, menu, x, clock, calendar, user, mail, map-pin, github, linkedin, pencil, trash, plus, upload, eye, log-out, chevron-right, arrow-right, copy, check, alert-triangle; chevron-down, chevron-left, chevron-up, layout-dashboard, file-text, newspaper, tags, image, users, settings, bell, trending-up, calendar-check, file-plus-2, info, circle-alert, shield-check, brain-circuit, code-xml, shield.
  - **D-4 — Dokunma alanı.** Figma hem 32/40 px düğme hem "44 px ve üzeri dokunma alanı" diyor. Karar: fareyle çizimdeki boylar; dokunmatik ekranda düğme, ikon düğmesi, filtre ve onay kutusunun dokunma alanı en az 44 px.
  - **D-5 — Logo kalınlığı.** Açıklama "yarı kalın", bileşenin kendisi normal kalınlıkta; ekranlar bileşeni kullanıyor. Karar: bileşendeki gibi normal kalınlık; "root", "and", "admin" üç ayrı renk.
  - **D-6 — "Gönderiliyor" düğmesi.** Figma'da yok. Karar: bu işte yok; ilk gerçek form (B-39) gönderirken düğmeyi devre dışı bırakır.
  - **D-7 — Alan kenarlığı.** Kenarlık rengi (`border/strong`) zemine karşı 1,61:1; WCAG kontrol sınırları için 3:1 ister (AA), otomatik denetim bunu ölçmez. Karar: bu işte Figma'daki değer kalır, konu backlog'da açık karardır (B-103) (öneri: Figma'da ayrı ve daha açık bir alan kenarlığı rengi, en geç B-39'dan önce); renk bütün ekranları etkilediği için ayrıca görülüp seçilmeli.
- Ziyaretçinin bugün gördüğü sayfa değişmez; bileşen sayfası canlıda kapalı kalır.
- Yalnız Şerit A dosyaları ve ortak belgeler değişir. Gerekirse simge paketi kendi `deps/` pull request'iyle gelir.
- Kapsam dışı: açık tema, Seçim listesinin özel çizilmiş açılır menüsü (tarayıcınınki kullanılır), tarih seçici, dosya yükleme alanı, anahtar (B-32), gezinme bağlantısı (B-34).

## Acceptance criteria

- [ ] AC-1 — Düğme dört tür ve üç boyutta, simgeli ve simgesiz, Figma'daki renk, boy, köşe ve yazıyla çizilir; varsayılan, üzerine gelme ve basılı görünümleri Figma ile (D-1, D-2 dahil) aynıdır. Aynı görünümlü bağlantı gerçek bir bağlantıdır.
- [ ] AC-2 — Devre dışı düğmeye tıklamak ve klavyeyle gitmek hiçbir şey yapmaz; düğme, istenmedikçe içinde bulunduğu formu göndermez.
- [ ] AC-3 — Klavyeyle gezilince düğme, ikon düğmesi, filtre ve onay kutusunda 2 px camgöbeği halka 2 px boşlukla görünür; düğmeye fareyle tıklayınca görünmez. Metin, arama, çok satırlı ve seçim alanında odak camgöbeği kenarlık ve ışıkla görünür.
- [ ] AC-4 — İkon düğmesinin erişilebilir adı vardır; adsız kullanım tip denetimini kırmızıya çevirir.
- [ ] AC-5 — Beş form alanı türü varsayılan, üzerine gelme, odak, hata ve devre dışı hâllerinde Figma'daki gibi çizilir; etikete tıklamak alana odaklanır, onay kutusunu değiştirir.
- [ ] AC-6 — Ekran okuyucuya her alanın adı (etiket gizliyken de), yardım metni ve hatası alanla bağlı verilir; hatalı alan "geçersiz" olarak işaretlidir ve hata metni görünür.
- [ ] AC-7 — Filtre seçili olup olmadığını dolguyla ve ekran okuyucuya durumla bildirir, klavyeyle seçilir; kategori etiketi tıklanamaz ve klavye sırasına girmez.
- [ ] AC-8 — D-3'teki 41 simge adıyla çizilir; listede olmayan ad tip denetimini kırmızıya çevirir. Yazının yanındaki simge ekran okuyucuya okunmaz. Logonun iki biçimi "rootandadmin" adıyla okunur.
- [ ] AC-9 — Bileşen sayfasında bütün tür ve durumlar görünür ve sayfa otomatik erişilebilirlik denetiminden hatasız geçer; devre dışı olmayan her düğme, etiket ve alan metninin karşıtlığı üzerine gelme ve basılıda da en az 4,5:1'dir. Dokunmatik ekranda D-4'teki öğelerin dokunma alanı en az 44 × 44 px'tir.
- [ ] AC-10 — `text/muted` `#848a98` ve D-2'deki üç renk koddaki tek kaynakta ve Figma dışa aktarımında aynıdır. `[color:red]` ve `shadow-[0_0_4px_red]` biçimindeki ham renkler doğrulamayı dosya ve satırıyla kırmızıya çevirir; bugünkü kod yeşil kalır.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
