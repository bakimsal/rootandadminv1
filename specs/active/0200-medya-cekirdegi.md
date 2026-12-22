# Spec 0200 — Medya çekirdeği

Status: In progress
Mode: lite
Plan: specs/plans/0200-plan.md
Sensitive area: SA-3
Self-check: done

Backlog: B-46 (P-5 — Medya, Şerit B)

## Intent

Yazarların blog yazılarına, haberlere ve yazar profillerine güvenli görseller yükleyip yeniden kullanabilmesi için sitenin önce sağlam bir medya çekirdeğine ihtiyacı var. Yanlış doğrulanmış bir görsel ya da temizlenmemiş bir çizim dosyası sitede kalıcı betik çalıştırmaya veya sunucu belleğinin tüketilmesine yol açabileceği için (SA-3), bu iş paketi tüm güvenlik ve depolama kurallarını ekransız olarak tek merkezde kurar. Modül; dosya türünü baytlardan doğrular, görselleri üst verilerinden arındırarak yeniden üretir, çizim dosyalarındaki tehlikeli içerikleri temizler, dosyaları yerel ya da uzak depoda saklar ve hangi görselin kaç içerikte kullanıldığını izler. Bilerek yapılmayanlar: yönetim panelindeki medya ekranları, görsel seçici arayüz bileşeni, HTTP yükleme/sunma uç noktaları (B-49) ve görsellerin içeriklere kapak olarak bağlanması (B-41, B-42).

## Requirements

- R-1 — **Tür ve boyut denetimi (BR-8, SA-3):** Yalnız PNG, JPG, WEBP ve SVG türündeki dosyalar kabul edilir; tür dosya adından ya da bildirilen içerik türünden değil, dosyanın ilk baytlarından belirlenir. Boş dosyalar ve okuma sırasında `5 MiB` (`5.242.880` bayt) sınırını aşan dosyalar, akışın tamamı belleğe alınmadan reddedilir.
- R-2 — **Raster görsellerin yeniden üretilmesi (SA-3):** PNG, JPG ve WEBP dosyaları kendi biçimlerinde yeniden kodlanarak içerdikleri kamera, konum ve diğer bütün üst veriler silinir. Bozuk görüntü verisi ya da herhangi bir kenarı `8192 px`'i veya toplam piksel sayısı `40.000.000`'ı aşan görseller reddedilir.
- R-3 — **SVG temizliği (SA-3):** SVG dosyalarında yalnız güvenli, durağan çizim öğeleri ve öznitelikleri korunur; betikler, yabancı nesne kapsayıcıları, animasyon/etkileşim öğeleri, olay öznitelikleri ve dış ya da gömülü veri bağlantıları çıkarılır. Bozuk yapıdaki, varlık/belge türü bildirimi içeren, temizlik sonrası geçerli kök çizimi kalmayan veya pozitif genişlik ve yüksekliği okunamayan SVG dosyaları reddedilir.
- R-4 — **Depolama ve ayrı medya adresi (SA-3):** Kabul edilen her dosyaya doğrulanan gerçek türüne uygun uzantıyla rastgele bir depo anahtarı verilir; özgün dosya adı depolama yolunda asla kullanılmaz. Dosyalar hem yerel depoda hem uzak nesne deposunda aynı davranışla saklanır ve silinir; dosya adresleri sitenin ana alan adından ayrı bir medya taban adresinden üretilir.
- R-5 — **Görünen ad ve alternatif metin:** Özgün dosya adı yol ayırıcılarından ve kontrol karakterlerinden arındırılarak yalnız görünen ad olarak saklanır. Yükleme sırasında alternatif metin isteğe bağlıdır ve daha sonra güncellenebilir.
- R-6 — **Listeleme ve getirme:** Kayıtlı medyalar en yeniden eskiye kullanım sayılarıyla birlikte listelenebilir ve kimliğiyle tekil olarak getirilebilir.
- R-7 — **Kullanım sayısı (BR-7):** Bir içeriğin kullandığı medyalar güncellendiğinde her medyanın kaç tekil içerikte kullanıldığı doğru tutulur; içerik silindiğinde o içeriğe ait kullanım bağları kaldırılır.
- R-8 — **Kalıcı silme ve tutarlılık (BR-7, BR-12):** Bir medya silindiğinde (kullanımda olsun ya da olmasın) kaydı, kullanım bağları ve depodaki dosyası kalıcı olarak silinir; silinen medya artık bulunamaz ve onu referans veren içeriklerin kapak görseli boş kalır. Yükleme sırasında kayıt tamamlanamazsa depoda sahipsiz dosya bırakılmaz.

## User experience

none — no user interface

- Bu iş paketinde ekran veya HTTP uç noktası yoktur; ekranlar, görsel seçici bileşen ve yükleme hata kartları **B-49 (`Spec 0205`)** kapsamındadır.
- Modülün döndürdüğü bütün doğrulama ve hata mesajları Türkçedir (`tr-TR`); hiçbir mesaj dosya yolu, yığın izi, veritabanı ayrıntısı ya da iç bağlantı bilgisi içermez.

## Constraints and out of scope

- Kararlar (Buğra Gedik, 2026-12-22, spec öncesi netleştirme soruları):
  - **D-1 — Raster biçimi ve çözünürlük sınırı.** PNG, JPG ve WEBP kendi biçiminde yeniden kodlanır; boyut sınırı `5 MiB` (`5.242.880` bayt), çözünürlük sınırı kenar başına en fazla `8192 px` ve toplamda en fazla `40.000.000` pikseldir; sınırları aşan veya bozuk dosyalar reddedilir.
  - **D-2 — SVG temizliği ve boyut zorunluluğu.** İzin listesi yaklaşımıyla tehlikeli öğe, olay özniteliği ve dış/veri bağlantıları çıkarılır; `<!DOCTYPE>`/`<!ENTITY>` bildirimleri, bozuk XML ve pozitif boyutu (`width`/`height` ya da `viewBox`) okunamayan SVG'ler reddedilir.
  - **D-3 — Kullanım sayacı ve silme sınırı.** Aynı içerikteki mükerrer medya kimlikleri tekilleştirilerek tekil içerik sayısı tutulur. Kullanımdaki medyanın silinmesi modülde engellenmez; kayıt ve dosya kalıcı olarak silinir, `medyaGetir` `null` döndüğü için `content` tablosuna doğrudan dokunulmadan kapak görseli boş kalır (`K-1`, `FD-3`).
  - **D-4 — HTTP uç noktaları ve alan adı yalıtımı.** B-46 yalnız modül, veri modeli, depo bağdaştırıcıları ve testlerdir; `app/api/medya/**` rotaları oturum sistemi (`B-38`) hazır olduğunda B-49'da açılır. Canlı/uzak depo yapılandırmasında medya taban adresinin site ana alan adıyla aynı olması reddedilir.
  - **D-5 — Görünen ad ve alternatif metin sınırları.** Alternatif metin yüklemede verilmezse `""` olur, sonradan güncellenebilir ve en fazla `500` karakterdir. Görünen ad yol öneklerinden (`/`, `\`) ve kontrol karakterlerinden temizlendikten sonra boş olamaz ve en fazla `200` karakterdir.
- Öz-denetimle eklenen kararlar (spec onayıyla kabul edilir):
  - **D-6 — Durağan SVG kuralı ve kök doğrulaması.** Animasyon/etkileşim öğeleri (`<animate>`, `<set>`, `<a>` vb.) ve kodlanmış/boşluklu `javascript:` ya da `data:` başvuruları da izin listesi dışındadır; yalnız belge içi `#kimlik` başvuruları korunur. İçinde `<svg>` geçen bir HTML belgesi SVG sayılmaz; kök öğe `<svg>` olmalıdır.
  - **D-7 — Depo ve kayıt tutarlılığı.** Dosya depoya yazıldıktan sonra kayıt adımı başarısız olursa depodaki dosya geri silinir; yetim dosya kalmaz.
  - **D-8 — Yerel depoda yol geçişi savunması.** Depo anahtarı rastgele üretilir; yerel depo bağdaştırıcısı kök klasör dışına çıkmaya çalışan anahtarları her durumda reddeder.
  - **D-9 — Geçersiz ve silinmiş kimlik savunması (`K-7`).** Biçimi geçersiz veya kaydı olmayan kimliklerde `medyaGetir` hata fırlatmadan `null` döner; `kullanimlariGuncelle` var olmayan medya kimliklerini yoksayar ve `icerikSilindi` kaydı olmayan içerik kimliğinde hata fırlatmaz.
- Şerit ve sözleşme sınırları ([ekip-plani.md](../../docs/ekip-plani.md)): `K-7` sözleşmesindeki dışa açık tip (`Medya`) ve fonksiyon imzaları (`medyaGetir`, `kullanimlariGuncelle`, `icerikSilindi`) aynen korunur. Yalnız Şerit B dosyaları ve ikisine açık belgeler değişir; yeni npm paketleri plan onayından sonra ayrı `deps/` dalıyla eklenir.
- "Şimdi" ve rastgele anahtar üretimi dışarıdan verilebilir ([testing.md](../../docs/testing.md), Determinism).
- Kapsam dışı: medya kütüphanesi ve dosya ayrıntıları ekranları, silme onay kutusu, yükleme hata kartları, `MedyaSecici` bileşeni ve "geçersiz yükleme" uçtan uca tarayıcı yolculuğu (B-49 / Spec 0205); içerik formlarında kapak görseli seçimi (B-41, B-42); yazar profil fotoğrafı ekranı (B-51).

## Acceptance criteria

- [ ] AC-1 — Geçerli PNG, JPG ve WEBP dosyaları yüklendiğinde tür ilk baytlardan belirlenir (yanlış uzantı veya yanlış bildirilen tür sonucu değiştirmez); görsel kendi biçiminde yeniden kodlanarak içindeki EXIF ve konum üst verileri tamamen silinir, rastgele anahtarla depoya yazılır ve pozitif `genislik`/`yukseklik`, bayt boyutu, medya taban adresinden üretilmiş `url`, temizlenmiş `ad` ve `altMetin` ile kaydedilir.
- [ ] AC-2 — Uzantısı `.png`, `.jpg`, `.webp` veya `.svg` olsa bile ilk baytları bu dört türden birine uymayan dosyalar (HTML, düz metin, yürütülebilir dosya, PDF, GIF), bozuk raster verisi ve kök öğesi `<svg>` olmayan HTML/XML girdileri Türkçe doğrulama hatasıyla reddedilir; depoya dosya ve veritabanına kayıt yazılmaz.
- [ ] AC-3 — Boş (`0` bayt) dosyalar, okunurken `5.242.880` baytı (`5 MiB`) aşan akışlar (akışın tamamı okunmadan durdurularak) ve herhangi bir kenarı `8192 px`'i ya da toplam piksel sayısı `40.000.000`'ı aşan raster görseller Türkçe doğrulama hatasıyla reddedilir; depoya dosya yazılmaz.
- [ ] AC-4 — Geçerli bir SVG yüklendiğinde içindeki `<script>`, `<foreignObject>`, animasyon/etkileşim öğeleri, `on*` olay öznitelikleri, dış bağlantılar (`http:`, `https:`, `//`), `javascript:` (boşluk/kodlama gizlemeleri dahil), `data:` URI'leri ve dış stil başvuruları çıkarılır; güvenli çizim öğeleri ve belge içi `#kimlik` başvuruları korunarak pozitif `genislik`/`yukseklik` (`width`/`height` veya `viewBox`) ile kaydedilir.
- [ ] AC-5 — Bozuk XML içeren, `<!DOCTYPE>` ya da `<!ENTITY>` bildirimi barındıran, temizlik sonrası geçerli kök `<svg>` öğesi kalmayan veya pozitif genişlik ve yüksekliği okunamayan SVG dosyaları Türkçe doğrulama hatasıyla reddedilir; depoya dosya yazılmaz.
- [ ] AC-6 — Kaydedilen depo anahtarı rastgele üretilir ve uzantısı yalnız doğrulanan türden türetilir; özgün dosya adındaki yol geçişleri (`../`, `/`, `\`) ve kontrol karakterleri depolama yoluna girmez ve görünen addan temizlenir. Temizlenmiş görünen ad boşsa veya `200` karakteri aşıyorsa ya da alternatif metin `500` karakteri aşıyorsa doğrulama hatası döner; yüklemede verilmeyen alternatif metin `""` olarak kaydedilir ve sonradan güncellenebilir.
- [ ] AC-7 — Kayıtlı medyalar yüklenme zamanına göre en yeniden eskiye kullanım sayılarıyla listelenir ve tekil kimlikle getirilir (`medyaGetir`); var olmayan ya da geçersiz biçimli kimliklerde `medyaGetir` hata fırlatmadan `null`, alternatif metin güncelleme ve silme işlemleri ise Türkçe "bulunamadı" sonucu döner. Hiçbir hata mesajı dosya yolu, yığın izi ya da bağlantı bilgisi içermez.
- [ ] AC-8 — `kullanimlariGuncelle(icerikId, medyaIdleri)` aynı içerikteki tekrar eden medya kimliklerini tekilleştirerek her medyanın kaç tekil içerikte kullanıldığını hesaplar; listeden çıkarılan medyanın sayacı düşer, `icerikSilindi(icerikId)` o içeriğin bütün bağlarını temizler, var olmayan veya geçersiz kimlikler hataya yol açmaz ve `K-7` sözleşme denetimi yeşil kalır.
- [ ] AC-9 — Bir medya silindiğinde (kullanım sayısı `0` da olsa pozitif de olsa) kaydı, kullanım bağları ve depodaki dosyası kalıcı olarak silinir ve ardından `medyaGetir` o kimlik için `null` döner. Yükleme sırasında kayıt işlemi başarısız olursa depoya yazılmış dosya geri silinir ve yetim dosya kalmaz.
- [ ] AC-10 — Hem yerel depo hem uzak nesne deposu bağdaştırıcısı kaydetme, silme ve medya taban adresinden URL üretme işlemlerini aynı sözleşmeyle yerine getirir; yerel bağdaştırıcı kök klasör dışına çıkan anahtarları, uzak depo yapılandırması ise site ana alan adıyla aynı olan veya geçersiz medya taban adresini reddeder.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
