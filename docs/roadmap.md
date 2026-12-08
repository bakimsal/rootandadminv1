# Roadmap

Phase scope, dependencies and exit criteria live here. The approach is in
[implementation-plan.md](implementation-plan.md); task status is in the
[backlog](../specs/backlog.md). Changes require an approved difference.

## P-1 — Yürüyen iskelet

Goal: Bütün katmanlardan (sayfa → modül → veritabanı) geçen ince bir yol ve gerçek hâle gelmiş doğrulama komutu.
Scope: Next.js iskeleti, araçlar, Docker'da PostgreSQL, en küçük içerik modeli ve örnek veri, `/blog/[slug]` dikey dilimi, FD-1…FD-4 denetimi, GitHub Actions CI, Vercel + Neon bağlantısı.
Deliverable: Vercel'deki canlı adreste örnek veriden gelen bir yazıyı gösteren, `npm run verify` ile doğrulanan uygulama.
Depends on: none
Done when: `npm run verify` yerelde ve CI'da yeşil; örnek yayımlanmış yazı canlı adreste görünüyor; örnek taslağın adresi 404 veriyor; FD kurallarından birine bilerek aykırı bir import doğrulama komutunu kırmızıya çeviriyor.
Out of scope: Tasarım sistemi bileşenleri, giriş ve panel, gerçek içerik ekranları.
Backlog: B-1

## P-2 — Tasarım sistemi

Goal: Figma'daki görsel dil kodda tek kaynaktan yönetilir.
Scope: Renk, yazı tipi, boşluk ve köşe değişkenleri; Düğme, Form alanı, Etiket, Simge, Logo, Yönetim/İçerik durumu, Yönetim/Bildirim, Yönetim/Anahtar bileşenleri; panel yerleşimi (kenar çubuğu, üst çubuk, mobil menü); site üst ve alt bilgisi.
Deliverable: Bileşenlerin bütün varyantlarını gösteren, yalnız geliştirme ortamında açılan bir bileşen sayfası.
Depends on: P-1
Done when: Her bileşenin varyantları Figma'daki karşılığıyla ekran görüntüsüyle karşılaştırılmış; bileşen sayfasında otomatik erişilebilirlik denetimi (axe) hata vermiyor; bileşenlerde ham renk kodu yok.
Out of scope: Ekranların kendisi.
Backlog: B-2

## P-3 — Güvenli erişim

Goal: Yalnız iki yazar panele girebilir (SA-1).
Scope: Giriş ve giriş hatası, iki adımlı doğrulama, yedek kodlar, şifremi unuttum / bağlantı gönderildi / yeni şifre, oturumlar ve oturum kapatma, kaba kuvvet kilidi, `requireSession`, panel kabuğu ve Gösterge Paneli iskeleti, hesap oluşturma betiği, Resend ile e-posta.
Deliverable: Masaüstü ve mobilde tasarımdaki giriş akışlarıyla panele girilebilen uygulama.
Depends on: P-2
Done when: BR-9, BR-10, BR-11 ve security.md'deki kimlik kuralları testlerle kanıtlı; her ölçüt bilerek bozulup bir kez kanıtlanmış; "giriş + 2FA" uçtan uca yolculuğun ilk yarısı yeşil.
Out of scope: Ayarlar ekranındaki diğer bölümler (P-7).
Backlog: B-3

## P-4 — Kategoriler & Etiketler

Goal: Yazarlar içerikleri düzenleyecek konuları yönetir.
Scope: Kategori ekleme, düzenleme, silme (onaylı); etiket ekleme, satır içi düzenleme, silme; masaüstü ve mobil ekranlar ve etiket işlemleri paneli.
Deliverable: Panelde çalışan Kategoriler & Etiketler ekranı.
Depends on: P-3
Done when: BR-6 ve BR-12'nin kategori/etiket kısmı testlerle kanıtlı; ekranların her hâli tasarımla karşılaştırılmış.
Out of scope: Kategorinin içeriklere atanması (P-6).
Backlog: B-4

## P-5 — Medya

Goal: Yazarlar görselleri güvenle yükler ve yeniden kullanır (SA-3).
Scope: Güvenli yükleme hattı, R2 ve yerel depo bağdaştırıcısı, medya kütüphanesi, dosya ayrıntıları, alternatif metin, kullanım sayısı, silme onayı, yükleme hataları; masaüstü ve mobil.
Deliverable: Panelde çalışan Medya ekranları.
Depends on: P-3
Done when: BR-7, BR-8 ve SVG temizliği testlerle kanıtlı, her ölçüt bilerek bozulup bir kez kanıtlanmış; "geçersiz yükleme" uçtan uca yolculuğu yeşil.
Out of scope: Görsellerin içeriklere kapak olarak atanması (P-6).
Backlog: B-5

## P-6 — Bloglar ve Haberler

Goal: Yazarlar içerik yazar, zamanlar ve yayımlar; yayımlanmamış içerik sızmaz (SA-2).
Scope: Blog ve Haber listeleri, yeni / düzenle ekranları ve editör, taslak–zamanlanmış–yayında geçişleri, başlık doğrulama, kaydetmeden ayrılma uyarısı, silme onayı, slug yönlendirmesi, okuma süresi, haberde önem seviyesi ve CVE; masaüstü ve mobil.
Deliverable: Panelden yazılıp yayımlanan içeriklerin `content/public` üzerinden okunabildiği uygulama.
Depends on: P-4, P-5
Done when: BR-1…BR-5, BR-12'nin içerik kısmı ve INV-1…INV-5 testlerle kanıtlı, SA-2 ölçütleri bilerek bozulup kanıtlanmış; "giriş → yaz → yayımla → sitede gör" ve "taslak 404" yolculukları yeşil.
Out of scope: Ziyaretçi sayfalarının nihai tasarımı (P-8).
Backlog: B-6

## P-7 — Yazarlar, Ayarlar, Gösterge Paneli

Goal: Panelin kalan ekranları gerçek veriyle çalışır.
Scope: Yazar profilleri ve herkese açık kart önizlemesi; Ayarlar (site bilgileri, yayın tercihleri, hesap güvenliği, oturumlar); Gösterge Panelindeki sayılar, son içerikler ve sıradaki yayın.
Deliverable: Panelin bütün ekranlarının masaüstü ve mobilde çalıştığı uygulama.
Depends on: P-6
Done when: Kaydedilen ayarlar (sayfa başına içerik, otomatik okuma süresi vb.) davranışa yansıyor ve testle kanıtlı; ekranlar tasarımla karşılaştırılmış.
Out of scope: Rol yönetimi (ilk sürümde tek rol).
Backlog: B-7

## P-8 — Ziyaretçi sayfaları

Goal: Okurlar yayımlanmış içeriği hızlı ve okunaklı sayfalarda okur.
Scope: Ana Sayfa, Bloglar, Blog detay, Haberler, Haber detay, Hakkımızda, 404, yükleniyor ve sonuç yok hâlleri; mobil ve tablet uyumu; meta etiketleri ve site haritası; güvenli önbellek ve yayımlamada yenileme.
Deliverable: Herkese açık sitenin ilk sürümü.
Depends on: P-2, P-6
Done when: Bütün sayfalar gerçek veriyle çalışıyor; site haritasında ve önbellekte yayımlanmamış içerik olmadığı testle kanıtlı; zamanlanmış içerik yayın zamanından en geç 5 dakika sonra görünüyor (BR-2).
Out of scope: Arama ve iletişim formu (B-18).
Backlog: B-8

Not: Ekip arkadaşı katıldığında P-8, P-2'den sonra örnek veriyle paralel başlayabilir; gerçek veriye bağlanması P-6'yı bekler.

## P-9 — Yayına hazırlık

Goal: İlk sürüm geri dönülebilir ve ölçülebilir biçimde yayında.
Scope: Gece yedekleri ve bir geri yükleme denemesi, uptime izleme, güvenlik başlıklarının doğrulanması, alan adı ve medya alan adı, başarı ölçütlerinin ölçülmesi, yazar hesaplarının canlıda oluşturulması.
Deliverable: Canlı alan adında çalışan, yedeklenen ve izlenen site.
Depends on: P-8
Done when: Bir yedekten boş veritabanına geri yükleme bir kez başarıyla denenmiş; mobil Lighthouse performans ≥ 90 ve erişilebilirlik ≥ 95 ölçülmüş; uptime izleme uyarı gönderiyor; iki yazar ilk içeriklerini yardımsız yayımlamış.
Out of scope: 2. sürüm özellikleri.
Backlog: B-9
