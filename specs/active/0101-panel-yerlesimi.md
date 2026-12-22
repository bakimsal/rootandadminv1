# Spec 0101 — Panel yerleşimi

Status: In progress
Mode: lite
Plan: specs/plans/0101-plan.md
Sensitive area: SA-1
Self-check: done

Backlog: B-33 (P-2 — Tasarım sistemi, Şerit A)

## Intent

Yazarlar yönetim panelinde nerede olduklarını görmeli ve bir bölümden diğerine tek tıkla geçmeli. Bu iş panelin her sayfasını saran çerçeveyi yapar: bilgisayarda solda menü ve üstte çubuk, telefonda açılıp kapanan bir menü. Baki ve Buğra'nın sonraki bütün panel sayfaları bu çerçevenin içine yerleşir. Panel bugün herkese kapalıdır ve bu iş onu açmaz; oturumu olmayan biri çerçevenin tek bir parçasını bile görmez. Bilerek yapılmayanlar: giriş ve gerçek çıkış, panel sayfalarının içeriği, arama, bildirimler, yazı düzenleme ekranının kendi üst çubuğu.

## Requirements

- R-1 — Panelin her sayfası aynı çerçevededir: menü, üst çubuk ve sayfanın kendi içeriği.
- R-2 — Menüde yedi bölüm bu sırayla vardır: Gösterge Paneli, Bloglar, Haberler, Kategoriler & Etiketler, Medya, Yazarlar, Ayarlar. Bulunulan bölüm belirgindir; bir bölümün alt sayfasında da o bölüm belirgin kalır.
- R-3 — Üst çubuk bulunulan bölümün adını gösterir. Geniş ekranda "+ Yeni İçerik" düğmesi Yeni Blog ve Yeni Haber seçeneklerini açar.
- R-4 — Menünün altında giriş yapan yazarın adı, "Yönetici" yazısı ve "Çıkış Yap" vardır.
- R-5 — Dar ekranda menü gizlidir; üst çubuktaki düğmeyle çekmece olarak açılır.
- R-6 — Çerçeve yalnız oturumu olan isteğe çizilir. Oturumsuz istek, çerçeveye ya da yazara ait hiçbir bilgi almadan girişe yönlenir (bugünkü koruma aynen kalır).
- R-7 — Çerçeve bileşen sayfasının "Panel yerleşimi" bölümünde görülebilir ve denenebilir.

## User experience

Tasarım: Figma — Yönetim/Yerleşim `23:69018` (geniş), Menü · Mobil `41:17321`, Gösterge Paneli · Mobil `41:15182` (dar üst çubuk), Yönetim/Yeni içerik menüsü `23:68993`.

| Parça | Durumlar |
|---|---|
| Menü bağlantısı | varsayılan, bulunulan bölüm, üzerine gelme, basılı, klavye odağı |
| Çekmece (dar ekran) | kapalı, açık |
| "+ Yeni İçerik" menüsü | kapalı, açık |

- **Çekmece:** açılınca odak içine girer ve içinde kalır, arkadaki sayfa kaydırılmaz ve kullanılamaz. Kapatma düğmesi, perdeye dokunma, Esc ya da bir bağlantı seçme kapatır; odak açan düğmeye döner. Çekmece açıkken ekran genişlerse çekmece kapanır.
- **"+ Yeni İçerik" menüsü:** düğme, dışarıya tıklama, Esc ya da bir seçenek kapatır; Esc odağı düğmeye geri verir. Klavyeyle sırayla gezilir.
- **İçeriğe geç:** klavyeyle ilk durak, menüyü atlayıp içeriğe götüren bir bağlantıdır; yalnız odaktayken görünür (Figma'da yok, WCAG 2.4.1).
- Ekran okuyucu menüyü adıyla ("Yönetim menüsü") ve bulunulan bölümü durumuyla okur.
- Menü ekrana sığmazsa kendi içinde kayar; "Çıkış Yap"a her boyda ulaşılır. Uzun yazar adı tek satırda kısalır.
- Yetki yok: girişe yönlenir (R-6). Boş, yükleniyor, hata ve başarılı hâller sayfalara aittir; çerçeve veri okumaz.

## Constraints and out of scope

- Kararlar (Abdulbaki Imsal, 2026-12-22, spec öncesi sorular):
  - **D-1 — Arama kutusu yok.** Arama 2. sürümde ([B-18](../backlog.md)); çalışmayan kutu konmaz.
  - **D-2 — Bildirim zili yok.** Ne göstereceği tanımlı değil (B-104).
  - **D-3 — Yedi bağlantı da vardır.** Sayfası gelmeyen bölüm "bulunamadı" açar; panel giriş sistemine (B-38, B-39) kadar kapalı olduğu için bunu kimse görmez.
  - **D-4 — "Çıkış Yap" bu işte yalnız görünümdür**; işlevi B-38'de bağlanır. O zamana kadar panele giren olmadığı için gerçek panelde çalışmayan bir düğmeyle karşılaşan olmaz.
  - **D-5 — Fotoğraf yerine adın baş harfleri** (ilk ve son sözcük, Türkçe büyük harfle: "Abdulbaki İmsal" → "Aİ"); fotoğraf B-51 ile gelir.
  - **D-6 — 1024 px ve üstü geniş düzen, altı dar düzen.** Dar üst çubukta Figma'daki gibi yalnız menü düğmesi ve bölüm adı vardır.
- Öz-denetimle eklenen kararlar (spec onayıyla kabul edilir):
  - **D-7 — Üst çubuktaki bölüm adı sayfanın ana başlığı değildir**; her sayfa kendi tek ana başlığını kendisi yazar. Böylece ekran okuyucu iki ana başlıkla karşılaşmaz.
  - **D-8 — Yeni içerik adresleri** `/yonetim/bloglar/yeni` ve `/yonetim/haberler/yeni`; sayfaları B-42 yapar.
  - **D-9 — Düzenleme ekranı** (B-42) kendi üst çubuğunu koyacak; çerçeve üst çubuğu menüden bağımsız bir parça olarak kurar, değiştirme yolu B-42'de yazılır.
- Adresler K-12 tablosundadır ([ekip-plani.md](../../docs/ekip-plani.md)). Yalnız Şerit A dosyaları ve ortak belgeler değişir; `(panel)/page.tsx` (Şerit B) değişmez.
- `requireSession`'ın davranışı değişmez; paneli geçici olarak açan bir ayar eklenmez.
- Kapsam dışı: panele özel yükleniyor, hata ve bulunamadı ekranları; giriş ekranları.

## Acceptance criteria

- [ ] AC-1 — Oturumsuz `/yonetim` isteği, bileşen sayfası ayarı açık da kapalı da olsa girişe yönlenir ve yanıtın hiçbir yerinde çerçevenin metni (menü bağlantıları, "Çıkış Yap", "Yönetici") ya da bir yazar adı geçmez.
- [ ] AC-2 — Panel çerçevesi oturum denetiminden geçmeden çizilmez ve gösterdiği ad oturumdaki yazarın adıdır; oturum denetimi yönlendirirse çerçeve hiç üretilmez.
- [ ] AC-3 — 1024 px ve üstünde menü solda 260 px, üst çubuk 64 px yüksekliğinde, Figma'daki renk ve yazıyla görünür; menü düğmesi görünmez. Sayfa kayınca menü ve üst çubuk yerinde kalır.
- [ ] AC-4 — Yedi bağlantı R-2'deki sırada, K-12'deki adreslere gider. Bulunulan bölüm hem renkle hem ekran okuyucuya bildirilir; `/yonetim/bloglar/yeni`'de Bloglar belirgindir, Gösterge Paneli yalnız `/yonetim`'de belirgindir ve üst çubuk aynı bölümün adını gösterir.
- [ ] AC-5 — 1024 px altında menü gizlidir; düğme çekmeceyi açar. Kapatma düğmesi, perde, Esc ve bağlantı seçmek kapatır; odak açıkken çekmecede kalır, kapanınca düğmeye döner; arkadaki sayfa kaymaz.
- [ ] AC-6 — Çekmece açıkken ekran 1024 px ve üstüne genişlerse çekmece kapanır ve sayfa kullanılabilir kalır.
- [ ] AC-7 — "+ Yeni İçerik" fareyle ve klavyeyle açılır, iki seçeneği D-8'deki adreslere gider; dışarı tıklama ve Esc kapatır, Esc odağı düğmeye döndürür.
- [ ] AC-8 — Klavyenin ilk durağı "İçeriğe geç"tir, odaktayken görünür ve odağı sayfa içeriğine taşır.
- [ ] AC-9 — Yazarın baş harfleri, adı ve "Yönetici" yazısı görünür; uzun ad düzeni bozmaz; 500 px yüksekliğindeki ekranda "Çıkış Yap"a kaydırarak ulaşılır. Arama kutusu ve zil yoktur.
- [ ] AC-10 — Çerçeve dar ve geniş düzende, menüler kapalı ve açıkken otomatik erişilebilirlik denetiminden hatasız geçer; dokunmatikte tıklanan her öğe en az 44 × 44 px'tir; 360 px genişlikte yatay kaydırma çıkmaz.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
