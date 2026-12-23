# Security

## Secrets

- Secrets never enter the repository, specs, prompts or chat. Local values live in an ignored file; an example file without values is committed.
- Agents never print a secret value, also not while debugging.
- Depo herkese açıktır ([0004](decisions/0004-barindirma.md)): örnek veri, test fikstürleri ve günlük çıktıları da gerçek bir anahtar, şifre ya da kişisel veri içermez. Yerelde `.env.local`, depoda değersiz `.env.example`; canlı ve ön izleme anahtarları Vercel ortam değişkenlerinde, yedek işi anahtarları GitHub Actions secrets'ta.

## Identity and access

Kararın gerekçesi: [0003](decisions/0003-kimlik-ve-oturum.md). Bu bölümün tamamı SA-1'dir.

- **Kimlik:** e-posta ve şifre. Şifreler argon2id ile özetlenir; 12–128 karakter, kırpılmaz, Unicode NFC'ye çevrilir. Herkese açık kayıt yoktur; yazar hesapları `scripts/hesap-olustur.ts` ile açılır ve şifreleri yenilenir ([architecture.md](architecture.md), Operations). Kurulumu olmayan hesap giremez (spec 0110, D-1).
- **İki adımlı doğrulama (BR-9):** her yazar için zorunlu; TOTP (30 saniyelik, 6 haneli, bir önceki ve bir sonraki dilim de geçer). Doğru şifre oturum değil, 10 dakikalık bir kod adımı açar (`__Host-giris-adimi` çerezi, veritabanında yalnız özeti); oturumu doğru kod açar ve aynı kod ikinci kez geçmez. TOTP sırrı ana anahtarla (`TWO_FACTOR_KEY`) AES-256-GCM ile, hesabın kimliğine bağlanarak şifrelenir. Kurulumda 10 tek kullanımlık yedek kod verilir; saklanan, ana anahtara bağlı özetleridir (HMAC), yani yalnız veritabanını ele geçiren kodları deneyerek bulamaz. Ana anahtar yoksa ya da yanlışsa giriş hata verir, ikinci adım atlanmaz. Yerel ve canlı ana anahtar ayrıdır; Abdulbaki Imsal üretir ve saklar, kaybolursa hesaplar `kurtar` komutuyla yeniden kurulur (spec 0110).
- **Oturumlar:** 32 baytlık rastgele jeton; veritabanında yalnız SHA-256 özeti. Çerez `__Host-oturum`: `httpOnly`, `Secure`, `SameSite=Lax`, yol `/`; `__Host-` öneki alt alan adlarının (ileride medya) bu çerezi yazmasını engeller. "Beni hatırla" işaretliyse 30 gün, değilse 12 saat; süre girişten sayılır, kullandıkça uzamaz. Şifre değişince ve şifre sıfırlanınca diğer oturumlar kapanır; Ayarlar'dan tek tek kapatılabilir. Girişten sonra yeni bir oturum kimliği verilir. "Çıkış Yap" yalnız o cihazdaki oturumu siler.
- **Kaba kuvvet:** 15 dakikada 5 hatalı şifreden sonra o hesap ve IP çiftine 15 dakikalık kilit; kod adımında (yedek kodlar dahil) kilit, IP'ye bakmadan hesabın tamamınadır ve "Çok fazla hatalı kod denendi" diye açıkça söylenir (spec 0110, D-8). Şifreyi bilen biri kod adımını tekrar tekrar kilitleyebilir; çözümü şifreyi yenilemektir (D-9). Bilinen sınır: aynı kişi kilide rağmen günde yaklaşık 480 kod deneyebilir ve her an 3 kod geçerli olduğu için tutturma olasılığı günde yaklaşık %0,14, 30 günde %4, bir yılda %41'dir; kalıcı çözüm B-109, B-39'un ön koşuludur. Deneme, şifre denetlenmeden önce sayılır (aynı anda gelen istekler sınırı aşamaz); kilitliyken doğru şifre de reddedilir ve süre uzamaz; IPv6'da `/64` ağı tek adrestir. IP, Vercel'in yazdığı `x-vercel-forwarded-for` başlığından okunur; sahte başlıkla denemesi B-39'dadır (plan 0102, P-2). İlk adımda hata mesajı her durumda aynıdır: "E-posta veya şifre hatalı"; kayıtsız e-postada da bir argon2 denetimi yapılır, süre hesabın varlığını belli etmez.
- **Şifre sıfırlama (BR-10):** 32 baytlık tek kullanımlık jeton, yalnız özeti saklanır, 30 dakika geçerli. Kayıtlı olsun olmasın her e-posta için aynı yanıt verilir; hesabın varlığı belli edilmez.
- **Yetki:** varsayılan cevap reddetmektir. Her Server Action, rota işleyicisi ve panel sayfası, sunucu tarafında ve ilk iş olarak `requireSession()` çağırır; middleware yalnız kolaylık içindir, güvenlik sınırı değildir ([conventions.md](conventions.md), Known traps). `src/modules/auth/koruma.test.ts` bunu yapmayan kodu dosya adıyla kırmızı yapar; bilerek herkese açık olan, gerekçesiyle oradaki `HERKESE_ACIK` listesine yazılır. İlk sürümde tek rol vardır (BR-11).
- **Panel çerçevesi (spec 0101):** yerleşim `requireSession()`'ın sonucundan tarayıcıya yalnız yazarın adını geçirir; e-posta ve kullanıcı kimliği istemci bileşenine verilmez.
- **Taslak gizliliği (SA-2):** ziyaretçi sayfaları yalnız `content/public` girişini kullanır (FD-1); panel sayfaları önbelleğe alınmaz; önizleme bağlantısı oturum ister.

## Input and output

- Her sınırda (Server Action, rota işleyicisi, URL parametresi, yüklenen dosya) girdi zod şemasıyla doğrulanır; şemadan geçmeyen girdi işlenmez.
  - Geçici istisna (spec 0003): zod'u ilk kullanan `auth` modülüdür (spec 0102); `/blog/[slug]`'daki slug, INV-3 biçimine birebir uyan bir düzenli ifade ve 200 karakter sınırıyla veritabanına gitmeden doğrulanıyor (`src/modules/content/visibility.ts`). Bu doğrulama ziyaretçi sayfaları genişlerken (P-8) şemaya taşınır.
- Çıktı React'in otomatik kaçışıyla basılır. Editör içeriği yapılandırılmış JSON olarak saklanır ve yalnız izin verilen düğüm türlerini tanıyan bir dönüştürücüyle gösterilir; kullanıcıdan gelen ham HTML `dangerouslySetInnerHTML` ile basılmaz.
- CSRF: Server Action'lar Next.js'in kaynak (Origin) denetimine dayanır; rota işleyicileri durum değiştiren isteklerde `Origin` başlığını kendileri denetler.
- Başlıklar: Content-Security-Policy, Strict-Transport-Security, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`; panelde `frame-ancestors 'none'`.
- Hata mesajları yığın izi, SQL, dosya yolu, iç kimlik ya da hesap varlığı bilgisi içermez.
- **Dosya yükleme (SA-3, BR-8):** tür uzantıdan değil dosyanın ilk baytlarından belirlenir; yalnız PNG, JPG, WEBP, SVG; en fazla 5 MB (sunucu tarafında, gövde okunurken). Raster görseller sharp ile yeniden kodlanır (EXIF ve konum bilgisi silinir). SVG, betik, olay öznitelikleri ve dış bağlantılar çıkarılarak temizlenir. Dosya adı rastgele verilir; özgün ad yalnız görünen ad olarak saklanır. Dosyalar sitenin ana alan adından değil, ayrı medya alan adından sunulur.

## Dependencies

- Yeni bir npm paketi, bir kişinin onayıyla eklenir; önce lisansı (MIT, Apache-2.0, BSD, ISC kabul; diğerleri sorulur), bakımı (son 12 ayda sürüm) ve bilinen açıkları (`npm audit`, GitHub Advisory) kontrol edilir. Onay spec'in planında ya da pull request açıklamasında yazılır.
- Lisans istisnası: `@axe-core/playwright` / `axe-core` MPL-2.0 (Abdulbaki Imsal, 2026-12-09, plan 0006). Yalnız testlerde kullanılır, değiştirilmez ve siteyle dağıtılmaz; MPL-2.0 yalnız değiştirilip dağıtılan dosyalarını açmayı ister.
- Sürümler tam sabittir (`save-exact=true`); `package-lock.json` depodadır; CI `npm ci` kullanır.
- `npm audit --audit-level=high` doğrulama komutunun bir adımıdır.

## Data

- **Kişisel veri:** yalnız iki yazarınki — ad, e-posta, profil fotoğrafı, ünvan, biyografi, sosyal bağlantılar (herkese açık profil alanları dahil). Şifre özeti, şifrelenmiş TOTP sırrı ve yedek kod özetleri hassas veridir; hiçbir zaman günlüğe ya da arayüze çıkmaz.
- **Oturum verisi:** IP ve tarayıcı bilgisi oturumla birlikte saklanır; 90 günü geçen oturum ve deneme kayıtları bir sonraki başarılı girişte silinir (zamanlanmış iş yok). Deneme kaydında e-posta ve IP yalnız birlikte özetlenmiş hâlde durur.
- **Okurlar:** okurlardan kişisel veri toplanmaz; analitik ve izleme çerezi yoktur.
- **Yedekler:** şifrelenmiş olarak ayrı, gizli bir R2 kovasında 30 gün saklanır ([architecture.md](architecture.md), Operations).
