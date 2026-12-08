# Product

## Problem and users

Abdulbaki İmsal ve Buğra Gedik siber güvenlik, yapay zeka ve yazılım üzerine öğrendiklerini derinlemesine teknik yazılar ve kısa güncel haberler olarak paylaşmak istiyor. Okurlar bu konulara meraklı geliştiriciler ve öğrenciler. Yazarların içeriği teknik bilgi gerektirmeden yazıp yayımlayabileceği, kendi tasarımlarına uygun bir yönetim paneli yok; önceki proje denemesi kullanılmadan bırakıldı.

## Goal

Yazarlar içeriklerini kendi panellerinden güvenle yazar, zamanlar ve yayımlar; okurlar bu içerikleri masaüstünde ve mobilde hızlı, okunaklı sayfalarda okur.

## First release

- Yönetim paneli (masaüstü ve mobil): giriş, iki adımlı doğrulama, şifre sıfırlama; Gösterge Paneli; Bloglar ve Haberler (oluşturma, düzenleme, taslak, zamanlama, yayımlama, silme); Kategoriler & Etiketler; Medya; Yazarlar; Ayarlar.
- Ziyaretçi sayfaları (masaüstü ve mobil): Ana Sayfa, Bloglar listesi, Blog detay, Haberler listesi, Haber detay, Hakkımızda, 404.
- Ekranların kaynağı Figma dosyası `eJ6XcbR6YJzbzIbxjsI79S` (Design System, Public – Desktop, Public – Mobile, Admin sayfaları).

## Languages

- Arayüz, doğrulama mesajları, bildirimler ve e-postalar: yalnız Türkçe (tr-TR).
- Tarih: `01 Kas 2026` biçimi; saat dilimi Europe/Istanbul. Sayılar tr-TR biçiminde (`1,2 MB`).
- Para birimi yok.

## Out of scope

- Arama ve iletişim formu — tasarımda var, ilk sürümü kısaltmak için 2. sürüme kaldı ([B-18](../specs/backlog.md)).
- Tablet için ayrı ekranlar — tasarımda yalnız Ana Sayfa ve Bloglar var; ilk sürüm duyarlı yerleşimle çalışır ([B-20](../specs/backlog.md)).
- Okur hesapları, yorumlar, bülten, çok dillilik, içerik sürüm geçmişi — ilk sürümün amacı için gerekli değil.
- Okur analitiği — okurlardan kişisel veri toplanmıyor ([security.md](security.md), Data).

## Success

- İki yazar ilk 10 içeriği panelden kimseden yardım almadan yayımlar.
- Ziyaretçi sayfaları mobilde Lighthouse performans puanı ≥ 90 ve erişilebilirlik puanı ≥ 95 alır.
- Yayından sonraki ilk ay içinde yayımlanmamış içerik sızıntısı ya da yetkisiz panel girişi olmaz.
