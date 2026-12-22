# Spec 0102 — Erişim çekirdeği: hesap, şifre, oturum

Status: In progress
Mode: lite
Plan: specs/plans/0102-plan.md
Sensitive area: SA-1
Self-check: done

Backlog: B-38 (P-3 — Güvenli erişim, Şerit A); B-100 da bu işte kapanır. İkinci parça: B-105 (spec 0110).

## Intent

Panele yalnız iki yazar girebilmeli; bugün panel herkese kapalı ve hesap diye bir şey yok. Bu iş girişin altındaki parçaları kurar: yazar hesabı, şifre denetimi, oturum, çok sayıda hatalı denemede kilit ve "Çıkış Yap". Hesabı bir yazar kendi bilgisayarındaki komutla açar; siteden kayıt olunmaz. Bilerek yapılmayanlar: giriş ekranları (B-39), iki adımlı doğrulama, yedek kodlar ve şifre sıfırlama e-postası (B-105). Giriş ekranı gelene kadar siteden giriş yapmanın hiçbir yolu yoktur.

## Requirements

- R-1 — **Hesap:** e-posta, ad ve şifreden oluşur; yalnız komutla açılır. Aynı e-postayla ikinci hesap açılamaz.
- R-2 — **Şifre denetimi:** doğru e-posta ve şifre yeni bir oturum açar. Yanlış şifre, kayıtlı olmayan e-posta ve kilit aynı yanıtı alır: "E-posta veya şifre hatalı".
- R-3 — **Kilit:** bir hesap ve internet adresi (IP) çifti 15 dakika içinde 5 hatalı şifre denerse o çift 15 dakika kilitlenir.
- R-4 — **Oturum:** "Beni hatırla" ile 30 gün, işaretsiz 12 saat geçerlidir; süre girişten başlar ve kullandıkça uzamaz.
- R-5 — **Panelin korunması:** panel yalnız geçerli oturumla açılır; başka her durumda hiçbir panel bilgisi vermeden girişe yönlendirir.
- R-6 — **Çıkış:** "Çıkış Yap" yalnız o cihazdaki oturumu kapatır ve giriş adresine götürür.
- R-7 — **Şifre yenileme komutu:** şifresini unutan yazarın şifresini, veritabanına erişimi olan kişi komutla yeniler; o hesabın bütün oturumları kapanır.
- R-8 — **Unutulan koruma:** oturum denetimi yapmayan yeni bir panel sayfası, işlemi ya da adresi doğrulama komutunu kırmızı yapar (B-100).
- R-9 — **Saklama:** şifre ve oturum anahtarı okunabilir hâlde saklanmaz ve günlüğe yazılmaz. IP ve tarayıcı bilgisi oturumla birlikte tutulur, 90 gün sonra silinir.

## User experience

Yeni ekran yoktur; görünümü spec 0101'de gelen "Çıkış Yap" düğmesi (kenar çubuğu ve telefon menüsü) çalışır hâle gelir.

| Parça | Durumlar |
|---|---|
| "Çıkış Yap" | varsayılan; çıkılıyor (ikinci kez basılamaz); hata: düğmenin altında "Çıkış yapılamadı. Tekrar dene.", ekran okuyucuya da bildirilir |
| Panel, oturum yok ya da geçersiz | girişe yönlenir (`/yonetim/giris`; ekranı B-39'a kadar "bulunamadı" verir) |
| Panel, veritabanına ulaşılamıyor | panel ve yazar bilgisi içermeyen hata yanıtı |

- Çıkıştan sonra tarayıcının geri tuşu panel içeriğini göstermez.
- Oturum başka yerden kapanmışken "Çıkış Yap"a basmak hata vermez, girişe götürür.
- **Komutlar** (terminalde, Türkçe): hesap açma e-posta, ad ve şifreyi; şifre yenileme e-posta ve yeni şifreyi sorar. Şifre yazılırken görünmez ve iki kez istenir. Hangi veritabanına yazılacağı (yerel ya da uzak, veritabanının adı) gösterilir ve onay istenir. Hata tek satırda ne yapılacağını söyler; yarım kalan komut hiçbir şey değiştirmez.

## Constraints and out of scope

- Kararlar (Abdulbaki Imsal, 2026-12-23, spec öncesi sorular):
  - **D-1 — B-38 ikiye bölündü.** İki adımlı doğrulama, yedek kodlar, şifre sıfırlama ve e-posta B-105'tedir (spec 0110). B-39 ikisini de bekler.
  - **D-2 — İki adımlı doğrulamayı hesap komutu açacak** (B-105) ve iki yazar için de açık olacak.
  - **D-3 — Kilit** şifrede hesap ve IP çiftine, 6 haneli kodda hesabın tamamına uygulanır (kod B-105). Böylece yalnız e-postayı bilen biri yazarı kendi adresinden kilitleyemez.
  - **D-4 — Oturum süresi uzamaz.**
  - **D-5 — Şifre yenilenince o hesabın bütün oturumları kapanır.** Telefonunu ve yedek kodlarını kaybeden yazar hesabını komutla kurtarır (B-105).
  - **D-6 — Gerçek e-posta gönderimi alan adıyla (P-9) açılır**; o zamana kadar şifre komutla yenilenir.
- Öz-denetimle eklenen kararlar (spec onayıyla kabul edilir):
  - **D-7 — Canlıda hesap açılmaz.** İlk canlı hesap B-105 bittikten sonra açılır; iki adımlı doğrulaması olmayan canlı hesap olmaz.
  - **D-8 — E-posta** baştaki ve sondaki boşluk silinip küçük harfe çevrilerek karşılaştırılır. **Şifre** 12–128 karakterdir, boşluk dahil her karakter geçerlidir, kırpılmaz; Türkçe harf farklı klavyelerde farklı kodlansa da aynı sayılır.
  - **D-9 — Kilit ayrıntıları:** kilitliyken doğru şifre de reddedilir ve denemeler kilidi uzatmaz. Başarılı giriş sayacı sıfırlar. Aynı anda gönderilen denemeler sınırı aşamaz. Kayıtlı olmayan e-posta da aynı kurala uyar. IPv6'da aynı ağdan (`/64`) gelen adresler tek adres sayılır, çünkü bir kişi bu adresleri sınırsız değiştirebilir.
  - **D-10 — Eski kayıtlar girişte temizlenir.** Zamanlanmış iş yoktur (architecture.md); her başarılı girişte bütün hesapların, girişi 90 günden eski oturumları ve 90 günden eski deneme kayıtları silinir. Kimse giriş yapmazsa silme bir sonraki girişe kalır.
  - **D-11 — Bilinen sınır:** çok sayıda farklı adresten yapılan şifre tahminini bu kilit tek başına durdurmaz; en az 12 karakter ve iki adımlı doğrulama (B-105) bunun içindir. Hesabın tamamını kilitlemek, e-postayı bilen herkesin yazarı dışarıda bırakmasına yol açardı.
- `requireSession` sözleşmesi (K-4: ad, dönen bilgiler, yönlendirme adresi) değişmez. Yalnız Şerit A dosyaları ve ortak belgeler değişir. Donmuş ortak dosya (`package.json`, `playwright.config.ts`) gerekirse ayrı ortak PR açılır.
- Güvenlik kuralları [security.md](../../docs/security.md), Identity and access; gerekçe [0003](../../docs/decisions/0003-kimlik-ve-oturum.md).
- Kapsam dışı: panelden şifre değiştirme ve oturum listesi (B-44); hesap silme, e-posta ve ad değiştirme; paneli oturumsuz açan geçici bir ayar.

## Acceptance criteria

- [ ] AC-1 — Geçerli oturumla `/yonetim` açılır ve o yazarın adını gösterir. Oturum yokken, biçimi bozuk, bilinmeyen, süresi dolmuş ya da kapatılmış oturumla girişe yönlenir. Veritabanına ulaşılamazken hata yanıtı verir. Panelin açılmadığı yanıtların hiçbirinde panel ya da yazar bilgisi yoktur.
- [ ] AC-2 — Doğru e-posta ve şifre her seferinde yeni bir oturum açar; e-postanın büyük/küçük harfi ve çevresindeki boşluk fark etmez. Yanlış şifre, kayıtlı olmayan e-posta ve kilit aynı yanıtı verir. Kayıtlı olmayan e-postada da şifre denetimi kadar iş yapılır; yanıt süresi hesabın varlığını belli etmez. Siteden giriş yapmayı sağlayan bir adres ya da işlem yoktur.
- [ ] AC-3 — Aynı hesap ve IP'den 15 dakikada 5 hatalı denemeden sonra doğru şifre de reddedilir; aynı hesap başka IP'den, aynı IP başka hesapla girebilir. 15 dakika sonra kilit açılır. Kilitliyken denemek süreyi uzatmaz; başarılı giriş sayacı sıfırlar. Aynı anda gönderilen 10 yanlış denemeden en çok 5'inin şifresi denetlenir. Aynı `/64` ağındaki IPv6 adresleri tek adres sayılır.
- [ ] AC-4 — Oturum "Beni hatırla" ile 30 gün, işaretsiz 12 saat geçerlidir; süre dolmadan hemen önce çalışır, dolunca çalışmaz ve arada kullanmak uzatmaz. Çerez sayfadaki betiklerden okunamaz, yalnız güvenli bağlantıyla gider ve başka siteden gönderilen formlarla gitmez.
- [ ] AC-5 — Veritabanında şifre ve oturum anahtarı okunabilir hâlde bulunmaz; veritabanındaki değer çerez olarak kullanılınca panel açılmaz. Başarılı ve hatalı giriş, çıkış ve veritabanı hatası sırasında günlüğe şifre, oturum anahtarı, e-posta ya da IP yazılmaz.
- [ ] AC-6 — Hesap açma komutu hesabı açar ve o hesapla oturum açılabilir. Kayıtlı e-posta, geçersiz e-posta, boş ad, 12'den kısa ya da 128'den uzun şifre, uyuşmayan ikinci şifre ve verilmeyen onay Türkçe bir satırla reddedilir ve hiçbir şey yazılmaz. Şifre ekranda, komutun parametrelerinde ve çıktısında görünmez.
- [ ] AC-7 — Şifre yenileme komutundan sonra eski şifre reddedilir, yenisi çalışır ve o hesabın bütün oturumları kapanmıştır; öbür yazarın oturumu açık kalır. Kayıtlı olmayan e-posta Türkçe bir satırla reddedilir.
- [ ] AC-8 — Geniş ve dar düzende "Çıkış Yap" girişe götürür; eski çerez artık panel açmaz, aynı yazarın başka cihazdaki oturumu açık kalır ve geri tuşu panel içeriğini göstermez. Oturumu zaten kapanmış yazar da girişe gider.
- [ ] AC-9 — Çıkış sürerken düğmeye ikinci kez basılamaz. Çıkış başarısız olursa kullanıcı panelde kalır, "Çıkış yapılamadı. Tekrar dene." yazısını görür, ekran okuyucu bunu duyurur ve yeniden denemek çalışır.
- [ ] AC-10 — Oturum denetimini ilk iş olarak yapmayan bir panel sayfası, panel yerleşimi, sunucu işlemi ya da rota işleyicisi eklenince doğrulama komutu dosyanın adıyla kırmızı olur. Bilerek herkese açık olanlar tek bir listede gerekçesiyle durur.
- [ ] AC-11 — Oturumla IP ve tarayıcı bilgisi saklanır. Başarılı girişte 90 günden eski oturum ve deneme kayıtları silinir, yenileri kalır.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
