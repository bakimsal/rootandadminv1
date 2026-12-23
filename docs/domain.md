# Domain

## Terms

| Term | Meaning | Not to be confused with |
|---|---|---|
| İçerik | Blog ya da Haber; ikisinin ortak adı | Medya (yalnız görsel dosyası) |
| Blog | Uzun teknik yazı; kategorisi, etiketleri, kapak görseli ve okuma süresi vardır | Haber |
| Haber | Kısa güncel yazı; Blog'dakilere ek olarak önem seviyesi (Kritik / Yüksek / Orta / Düşük) ve isteğe bağlı CVE kimliği vardır | Blog |
| Durum | İçeriğin yaşam evresi: Taslak, Zamanlanmış ya da Yayında | Önem seviyesi |
| Yayın tarihi | İçeriğin ziyaretçiye açıldığı (ya da açılacağı) an | Oluşturma ve güncelleme tarihi |
| Slug | İçeriğin adreste görünen kısa adı, örn. `sql-injection-temelden-ileri-seviyeye` | Başlık |
| Kategori | İçeriğin ait olduğu tek ana konu; kategorisi olmayan içerik "Kategorisiz" sayılır | Etiket |
| Etiket | İçeriğe eklenen serbest anahtar kelime; bir içerikte birden çok olabilir | Kategori |
| Medya | Panelden yüklenen görsel dosyası ve alternatif metni | İçerik |
| Kapak görseli | İçeriğin listelerde ve detay sayfasında gösterilen medyası | — |
| Yazar | Panele girebilen kişi; ilk sürümde Abdulbaki İmsal ve Buğra Gedik | Okur (girişi olmayan ziyaretçi) |
| Yönetici | İlk sürümdeki tek rol; her işlemi yapabilir | — |
| Okuma süresi | İçeriğin dakika cinsinden tahmini okunma süresi | — |
| İki adımlı doğrulama (2FA) | Şifreden sonra doğrulama uygulamasındaki 6 haneli kodun (ya da yedek kodun) istenmesi | — |
| Yedek kod | Doğrulama uygulamasına erişilemediğinde bir kez kullanılabilen kod | Sıfırlama bağlantısı |
| Ziyaretçi | Sitenin herkese açık sayfalarını giriş yapmadan okuyan kişi | Yazar |

## Business rules

- BR-1 — Ziyaretçi yalnız Yayında durumundaki içerikleri görür.
- BR-2 — Zamanlanmış bir içerik, yayın tarihi geldikten en geç 5 dakika sonra ziyaretçiye Yayında olarak görünür.
- BR-3 — Bir içeriği yayımlamak ya da zamanlamak için başlık, slug, özet, kategori ve kapak görseli zorunludur; Haber için ayrıca önem seviyesi. Taslak olarak kaydetmek için yalnız başlık yeterlidir.
- BR-4 — Okuma süresi kelime sayısından hesaplanır: dakikada 200 kelime, yukarı yuvarlanır, en az 1 dakika. Ayarlardan otomatik hesap kapatılırsa yazar süreyi elle girer.
- BR-5 — Yayında bir içeriğin slug'ı değişirse eski adres yeni adrese kalıcı olarak yönlendirilir.
- BR-6 — Bir kategori silinirse içerikleri silinmez, "Kategorisiz" olur; bir etiket silinirse yalnız içeriklerden kaldırılır.
- BR-7 — Kullanımdaki bir medya dosyası silinmeden önce kaç içerikte kullanıldığı gösterilir; silinirse o içeriklerin kapak görseli boş kalır.
- BR-8 — Medya olarak yalnız PNG, JPG, WEBP ve SVG kabul edilir; dosya başına en fazla 5 MB.
- BR-9 — İki adımlı doğrulama her yazar için zorunludur: yazar, girişte şifreden sonra 6 haneli kodu ya da kullanılmamış bir yedek kodu girer.
- BR-10 — Şifre sıfırlama bağlantısı 30 dakika geçerlidir ve tek kullanımlıktır.
- BR-11 — Her iki yazar da her içeriği, kategoriyi, etiketi, medyayı ve ayarı düzenleyebilir; ilk sürümde tek rol vardır: Yönetici.
- BR-12 — İçerik, kategori, etiket ve medya silmek kullanıcıdan onay ister; silme kalıcıdır.

## Invariants

- INV-1 — Yayında bir içeriğin yayın tarihi doludur ve şimdiden ileride değildir.
- INV-2 — Zamanlanmış bir içeriğin yayın tarihi doludur ve zamanlandığı anda gelecektedir.
- INV-3 — Slug yalnız küçük harf a–z, rakam ve tekli tireler içerir (başta ve sonda tire yok), en fazla 200 karakterdir ve kendi türü içinde benzersizdir; Blog ve Haber adresleri ayrıdır (`/blog/…`, `/haberler/…`).
- INV-4 — Her içeriğin bir yazarı ve en fazla bir kategorisi vardır.
- INV-5 — Yayımlanmamış (Taslak ya da yayın tarihi gelmemiş Zamanlanmış) içerik ziyaretçiye hiçbir yoldan ulaşmaz: sayfa, liste, site haritası, önbellek ve önizleme bağlantısı dahil.

## Sensitive areas

- SA-1 — Erişim — panel girişi, iki adımlı doğrulama, yedek kodlar, şifre sıfırlama, oturumlar ve panelin korunması (BR-9, BR-10, BR-11) — bir hata sitenin ele geçirilmesi demek; siber güvenlik blogu için itibar kaybı.
- SA-2 — Taslak gizliliği — yayımlanmamış içeriğin ziyaretçiye hiçbir yoldan ulaşmaması (BR-1, BR-2, INV-5) — yayımlanmamış ya da ambargolu bilgi geri alınamaz biçimde sızar.
- SA-3 — Dosya yükleme — tür ve boyut denetimi, SVG temizliği, dosyaların sunulması (BR-8) — kötü amaçlı dosya sitede kalıcı XSS'e ya da sunucuya saldırıya yol açar.
