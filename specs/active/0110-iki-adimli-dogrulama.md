# Spec 0110 — İki adımlı doğrulama ve yedek kodlar

Status: In progress
Mode: lite
Plan: specs/plans/0110-plan.md
Sensitive area: SA-1
Self-check: done

Backlog: B-105 (P-3 — Güvenli erişim, Şerit A). Şifre sıfırlama ve e-posta: B-108 (spec 0111).

## Intent

Şifresi ele geçirilen bir yazarın hesabı yine de açılmamalı. Bu iş girişe ikinci adımı ekler: şifreden sonra telefondaki doğrulama uygulamasının 6 haneli kodu, telefon yoksa bir yedek kod istenir. Kurulumu hesap komutu yapar; telefonunu ve yedek kodlarını kaybeden yazarın hesabı da komutla kurtarılır. Bilerek yapılmayanlar: giriş ekranları (B-39), şifre sıfırlama ve e-posta (B-108), panelden kurulum (B-44). Giriş ekranı gelene kadar siteden giriş yapmanın hiçbir yolu yoktur.

## Requirements

- R-1 — **İki adım:** doğru e-posta ve şifre oturum açmaz, yalnız kod adımını açar. Oturum, doğru kodla açılır (BR-9).
- R-2 — **Zorunluluk:** kurulumu olmayan hesap giremez.
- R-3 — **Süre:** kod adımı 10 dakika geçerlidir; sonra baştan giriş yapılır. "Beni hatırla" seçimi ilk adımda verilir, oturuma geçer.
- R-4 — **Tek kullanım:** bir kod ikinci kez kullanılamaz.
- R-5 — **Yedek kod:** kurulumda 10 kod verilir; her biri 6 haneli kodun yerine bir kez kullanılır.
- R-6 — **Kilit:** 15 dakikada 5 hatalı koddan sonra hesabın kod adımı 15 dakika kilitlenir; hangi adresten denendiği fark etmez.
- R-7 — **Kurulum:** hesap açma komutu anahtarı gösterir, telefondaki ilk kodu sorar; kod doğruysa hesabı açar ve yedek kodları bir kez gösterir.
- R-8 — **Kurtarma:** bir komut hesabın telefon kurulumunu ve yedek kodlarını yeniler; eskileri geçersiz olur, bütün oturumlar kapanır.
- R-9 — **Saklama:** telefon anahtarı ana anahtarla şifrelenir; yedek kodların kendisi saklanmaz. Veritabanını ele geçiren biri ana anahtar olmadan kod üretemez ve yedek kodları bulamaz. Hiçbiri günlüğe yazılmaz.
- R-10 — **Ana anahtar** yoksa ya da yanlışsa kimse giremez; ikinci adım hiçbir durumda atlanmaz.

## User experience

Yeni ekran yoktur; ekranlar B-39'dadır (Figma `65:5116`, mobil `65:5463`). Bu işin verdiği yanıtlar:

| Durum | Yanıt |
|---|---|
| Yanlış, süresi geçmiş ya da kullanılmış kod | "Kod hatalı veya süresi dolmuş." |
| Kod adımı kilitli | "Çok fazla hatalı kod denendi. 15 dakika sonra yeniden dene." |
| 10 dakika geçti ya da adım geçersiz | "Giriş süresi doldu. Baştan giriş yap." |
| Kurulumu olmayan hesap | yanlış şifreyle aynı: "E-posta veya şifre hatalı" |

**Komutlar** (terminalde, Türkçe)

- **Hesap açma:** e-posta, ad, onay, anahtar, telefondaki kod, şifre (iki kez) sırasıyla. Anahtar dörderli gruplar hâlinde, uygulamada görünecek adla birlikte yazılır. Kod yanlışsa yeniden sorulur; üçüncü yanlışta komut hiçbir şey yazmadan durur. Yedek kodlar en sonda, saklama uyarısıyla görünür.
- **Kurtarma:** e-posta, onay, yeni anahtar, telefondaki kod; sonda yeni yedek kodlar.
- **Ana anahtar üretme:** rastgele bir anahtarı ve nereye konacağını (yerelde `.env.local`, canlıda Vercel, ikisi için ayrı) gösterir; hiçbir yere yazmaz.
- Yarım kalan komut hiçbir şey değiştirmez. Ana anahtar yoksa komut soru sormadan ne yapılacağını söyleyerek durur.

## Constraints and out of scope

- Kararlar (Abdulbaki Imsal, 2026-12-23, spec öncesi sorular):
  - **D-1 — İki adımlı doğrulama zorunludur.**
  - **D-2 — Kurulum anahtarı elle yazılarak yapılır**, karekod yok; ilk kod doğrulanmadan kurulum bitmez.
  - **D-3 — Kod adımı 10 dakika** sürer, aynı kod ikinci kez kullanılamaz.
  - **D-4 — Ana anahtarı Abdulbaki Imsal üretir ve saklar**; yerel ve canlı anahtar ayrıdır, sohbete ve depoya girmez. Kaybolursa iki hesap da kurtarma komutuyla yeniden kurulur.
  - Önceki kararlar geçerlidir (spec 0102): kod kilidi hesabın tamamınadır (D-3), canlıda hesap bu iş bitince açılır (D-7).
- Öz-denetimle eklenen kararlar (spec onayıyla kabul edilir):
  - **D-5 — B-105 ikiye bölündü.** Şifre sıfırlama ve e-posta ayrı bir yetenek ve birlikte 16 kadar ölçüt ediyordu; B-108'e (spec 0111) geçti. B-39 ikisini de bekler. O işin verilmiş kararları: şifrede yalnız uzunluk kuralı (Figma'daki büyük harf, rakam ve sembol satırları B-39'da kalkar); bağlantı dakikada 1, saatte 5.
  - **D-6 — Saat farkı:** telefonun saati biraz kaymış olabilir; bir önceki ve bir sonraki 30 saniyenin kodu da kabul edilir.
  - **D-7 — Yedek kod** büyük/küçük harf, boşluk ve tire fark etmeden kabul edilir; yanlış yedek kod da kilide sayılır.
  - **D-8 — Kilit yanıtı açıktır.** Bu adıma yalnız şifreyi bilen gelir; yazar kilidi görünce şifresinin başkasında olduğunu anlayabilir. Kilitliyken doğru kod da reddedilir, denemeler süreyi uzatmaz.
  - **D-9 — Bilinen sınır:** şifreyi bilen biri kod adımını tekrar tekrar kilitleyebilir. Çözümü şifreyi yenilemektir; şifre yenilenince açık kod adımları iptal olur ve saldırgan bu adıma ulaşamaz.
  - **D-10 — Kurulumu olmayan eski hesaplar** (yalnız yerel denemeler) kurtarma komutuyla kurulur.
- `requireSession` sözleşmesi (K-4) değişmez. Yeni paket yok (`otplib` kurulu). Yalnız Şerit A dosyaları ve ortak belgeler değişir.
- Güvenlik kuralları [security.md](../../docs/security.md), Identity and access; gerekçe [0003](../../docs/decisions/0003-kimlik-ve-oturum.md).
- Kapsam dışı: güvenilen cihaz (kodu bir süre sormama), SMS ile kod, ana anahtarı değiştirip eski kurulumları koruma, kalan yedek kod sayısını gösterme (B-44).

## Acceptance criteria

- [ ] AC-1 — Doğru e-posta ve şifre oturum açmaz; açılan kod adımıyla `/yonetim` açılmaz. Doğru kod oturum açar; "Beni hatırla" seçimine göre 30 gün ya da 12 saat sürer. Kod adımı 10 dakika dolmadan hemen önce çalışır, dolunca çalışmaz; başarıyla kullanılan adım yeniden kullanılamaz. Siteden giriş yapmayı sağlayan bir adres ya da işlem yoktur.
- [ ] AC-2 — Şimdiki, bir önceki ve bir sonraki 30 saniyenin kodu kabul edilir; daha eskisi ve daha yenisi reddedilir. Kullanılmış bir kod aynı ya da başka bir kod adımında reddedilir; aynı anda iki kez gönderilirse yalnız biri oturum açar.
- [ ] AC-3 — Kurulumdaki 10 yedek kodun her biri bir kez çalışır, ikinci kez ve başka hesapta çalışmaz; aynı anda iki kez gönderilirse yalnız biri oturum açar. Büyük/küçük harf, boşluk ve tire fark etmez.
- [ ] AC-4 — Farklı adreslerden gelse de 15 dakikada 5 hatalı koddan (yedek kodlar dahil) sonra doğru kod da kilit yanıtıyla reddedilir; başka hesap etkilenmez, 15 dakika sonra açılır, kilitliyken denemek süreyi uzatmaz, başarılı giriş sayacı sıfırlar. Aynı anda gönderilen 10 yanlış koddan en çok 5'i denetlenir. Yeni bir kod adımı açmak sayacı sıfırlamaz.
- [ ] AC-5 — Kurulumu olmayan hesap doğru şifreyle de giremez ve yanlış şifreyle aynı yanıtı alır.
- [ ] AC-6 — Ana anahtar yokken, biçimi bozukken ya da başka bir anahtarken hiçbir kod ya da yedek kod oturum açmaz ve hata yanıtı döner.
- [ ] AC-7 — Veritabanında telefon anahtarı, yedek kod ve kod adımının anahtarı okunabilir hâlde bulunmaz. Yedek kodların saklanan hâli ana anahtar olmadan doğrulanamaz. Bir hesabın şifrelenmiş anahtarı başka hesaba kopyalanınca çalışmaz. Giriş, hata ve komutlar sırasında günlüğe kod, yedek kod, telefon anahtarı, ana anahtar ya da kod adımının anahtarı yazılmaz.
- [ ] AC-8 — Hesap açma komutu doğru kodla hesabı açar; açılan hesaba telefondaki kodla ve gösterilen yedek kodlarla girilir. Üç yanlış kod, geçersiz şifre, verilmeyen onay, eksik ana anahtar ya da yarıda kesme hiçbir şey yazmaz ve Türkçe bir satırla durur. Yedek kodlar hesap yazılmadan gösterilmez; şifre ekranda görünmez.
- [ ] AC-9 — Kurtarma komutundan sonra eski telefon anahtarı ve eski yedek kodlar çalışmaz, yenileri çalışır; o hesabın bütün oturumları ve açık kod adımları kapanır, öbür yazar etkilenmez, şifre değişmez. Kurulumu olmayan hesabı da kurar.
- [ ] AC-10 — Şifre yenileme komutu o hesabın açık kod adımlarını iptal eder; şifre denetimi ya da kod denetimi sürerken yenilenen şifre ya da kurulum eski bilgilerle oturum açtırmaz.
- [ ] AC-11 — Başarılı girişte süresi geçmiş kod adımları ve 90 günden eski hatalı kod kayıtları silinir, yenileri kalır. Ana anahtar üretme komutu her seferinde farklı ve geçerli bir anahtar gösterir, hiçbir dosyayı değiştirmez.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
