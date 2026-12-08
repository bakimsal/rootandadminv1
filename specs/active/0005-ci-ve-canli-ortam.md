# Spec 0005 — CI ve canlı ortam

Status: In progress
Mode: lite
Plan: specs/plans/0005-plan.md
Sensitive area: none
Self-check: done

Backlog: B-14 (P-1 — Yürüyen iskelet), B-26

## Intent

Bugün "kod iyi mi?" sorusunu yalnız geliştiricinin makinesindeki `npm run verify` cevaplıyor ve site yalnız yerelde açılıyor. Bu iş iki şey ekler: her pull request'te doğrulama komutu GitHub'da kendiliğinden çalışır ve kırmızıyken `main`'e birleştirilemez; `main`'e birleştirilen kod internette herkese açık bir adreste, kendi veritabanıyla yayına girer, her pull request de canlı veriye dokunmayan bir ön izleme adresi alır. Böylece P-1'in çıkış ölçütleri ([roadmap.md](../../docs/roadmap.md)) karşılanır. Ayrıca uçtan uca test dosyası, doğru komut dışında çalıştırılırsa yanıltmak yerine açık bir hata verir (B-26). Bilerek yapılmayanlar: alan adı (P-9), gece yedeği ve R2 (P-9), e-posta (Resend), izleme servisi (B-16), önbellek (P-8).

## Requirements

- R-1 — `main`'e açılan her pull request'te ve `main`'e yapılan her birleştirmede doğrulama komutunun tamamı GitHub'da temiz bir makinede çalışır; sonuç pull request'te görünür.
- R-2 — Doğrulama kırmızıysa pull request `main`'e birleştirilemez.
- R-3 — CI hiçbir gizli anahtar kullanmaz; herkese açık depoya dışarıdan açılan bir pull request de aynı denetimden geçer ve hiçbir anahtara erişemez.
- R-4 — `main`'e birleştirilen kod canlı adreste yayına girer; canlı ortamın kendi veritabanı vardır.
- R-5 — Her pull request kendi ön izleme adresini alır; ön izleme canlı veritabanından ayrı bir veritabanı kopyası kullanır ve canlı veriyi değiştiremez.
- R-6 — Veritabanı şeması değişiklikleri (migration'lar) canlıya ve ön izlemeye yayına alma sırasında kendiliğinden uygulanır; uygulanamazsa yayına alma başarısız olur ve önceki sürüm yayında kalır.
- R-7 — Ziyaretçiye görünürlük kuralı canlıda da aynıdır: yayımlanmış örnek yazı görünür, taslak ve zamanı gelmemiş örnek yazı 404 verir.
- R-8 — Canlı ve ön izleme ortamı ardışık isteklerde veritabanı bağlantı hatası vermez.
- R-9 — Uçtan uca test dosyası, test veritabanının adresi verilmeden çalıştırılırsa hangi komutla çalıştırılması gerektiğini söyleyen Türkçe bir hatayla durur.
- R-10 — Hiçbir bağlantı adresi, şifre ya da anahtar depoya, CI günlüğüne ya da sohbete girmez.
- R-11 — Canlı ya da ön izleme ortamının sağlıklı olduğu (görünürlük kuralı ve ardışık isteklerde hata olmaması) tek bir komutla, istenen adrese karşı tekrar tekrar denetlenebilir.

## User experience

none — no user interface (geliştirici araçları ve barındırma; ziyaretçi sayfaları spec 0003'teki gibi).

## Constraints and out of scope

- Barındırma kararı: [0004](../../docs/decisions/0004-barindirma.md) — Vercel Hobby (Frankfurt), Neon Free (Frankfurt), depo herkese açık. Maliyet 0 kalmalı: ücretli plan, ücretli eklenti ya da ücretli CI dakikası gerektiren bir seçim yapılmaz (herkese açık depoda GitHub Actions ücretsizdir).
- Hesap açma, şifre, OAuth izni, bağlantı adreslerini girmek ve GitHub depo ayarları **geliştiricinindir**; ajan bunları yapmaz, her adımı plan sırasıyla yazar ve sırası gelince söyler. Ajan kodu, CI dosyasını ve belgeleri yazar.
- Kapsam dışı: alan adı ve HTTPS sertifikası ayarı (P-9; Vercel'in verdiği `*.vercel.app` adresi kullanılır), gece `pg_dump` yedeği ve R2 (P-9), Resend, uptime izleme (B-16), önbellek (P-8), Türkçe 404 sayfası (B-27).

**Varsayımlar** (lite mod, hassas alan dışı; her biri öneridir):

- A-1 — Hassas alan: yok. Ziyaretçi kodu değişmiyor; canlıda yalnız örnek veri var. SA-2'nin (taslak gizliliği) canlıda da tuttuğu yine de AC-5 ile gösterilir.
- A-2 — CI, uçtan uca ve entegrasyon testlerini yereldeki gibi Testcontainers ile çalıştırır (GitHub'ın Ubuntu makinelerinde Docker hazır gelir); implementation-plan'daki "PostgreSQL servisi" gerekmez. Neden: yerel ve CI aynı yolu izler, CI'da veritabanı ayarı ve anahtar olmaz.
- A-3 — Neon, Vercel'e Vercel Marketplace'teki Neon entegrasyonuyla (ücretsiz plan) bağlanır: entegrasyon canlı veritabanını açar, her ön izleme için otomatik bir Neon dalı oluşturur ve bağlantı adreslerini Vercel ortam değişkenlerine kendisi yazar. Neden: adresleri elle kopyalamak gerekmez, R-5 ve R-10 kendiliğinden sağlanır. Seçenek: Neon'da ayrı hesap ve elle ortam değişkeni (daha çok elle adım, ön izleme dalı yok).
- A-4 — Örnek veri canlı veritabanına bir kez, geliştiricinin kendi terminalinde çalıştırdığı tek bir komutla yüklenir (bağlantı adresini ajan görmez); ön izleme dalları canlıdan kopyalandığı için örnek veriyi de taşır. Örnek veri gerçek içerik başlamadan önce kaldırılır (P-9; backlog'a yazılır). Seçenek: her derlemede seed çalıştırmak (canlıya her yayında örnek veri yazar; önerilmez).
- A-5 — `main` koruması (zorunlu CI denetimi, doğrudan push yok) GitHub depo ayarlarından geliştirici tarafından açılır; ajan ayarın adımlarını ve denetimin adını yazar.
- A-6 — Vercel'deki Node sürümü projenin `engines` aralığına (`>=26.14.0 <27`) uymalıdır. Vercel Node 26'yı sunmuyorsa PLAN durur ve geliştiriciye sorulur (sürüm aralığı bir karar, sessizce gevşetilmez).
- A-7 — Bağlantı havuzu denemesi ([implementation-plan.md](../../docs/implementation-plan.md), Risks) bu işin ilk adımıdır; sonucu architecture.md'deki veri erişimi satırına yazılır.
- A-8 — Hesaplar açıldıktan sonra toplanan kanıtlar (AC-3, AC-6) ekran görüntüsü değil komut çıktısıdır (örn. `gh api` ile dal koruması, Neon/Vercel CLI ya da panelden kopyalanan metin) ve plana yazılmadan önce bağlantı adresi, şifre ya da anahtar içermediği denetlenir (öz-denetim G-4, Abdulbaki Imsal, 2026-12-08). Neden: depo herkese açık; metin denetlenebilir, görüntü değil.

Öz-denetimle eklenenler (G-1…G-3, Abdulbaki Imsal, 2026-12-08): canlı ve ön izleme denetimi tek komutla tekrarlanabilir (R-11, AC-5, AC-8); CI işinin süre sınırı ve aynı dala yeni push gelince eski çalışmanın iptali (AC-1).

## Acceptance criteria

- [ ] AC-1 — `main`'e açılan bir pull request'te ve `main`'e birleştirmede GitHub Actions `npm ci` ardından `npm run verify`'ın tamamını çalıştırır; bu spec'in pull request'inde iş yeşildir. İşin 20 dakikalık süre sınırı vardır; aynı pull request'e yeni bir push gelince o dalın süren eski çalışması iptal edilir (`main`'deki çalışmalar iptal edilmez).
- [ ] AC-2 — Doğrulamayı bilerek kırmızıya çeviren bir commit (geçici bir dalda, sonra silinir) CI işini kırmızıya çevirir ve pull request'te kırmızı görünür.
- [ ] AC-3 — `main` korunur: CI işi zorunlu denetimdir; kırmızı ya da bekleyen bir pull request birleştirilemez ve `main`'e doğrudan push reddedilir. Kanıt: dal koruması ayarının `gh api` çıktısı (A-8).
- [ ] AC-4 — CI iş tanımı hiçbir secret'a başvurmaz; CI günlüğünde bağlantı adresi ya da şifre yoktur (testlerin geçici veritabanı adresi hariç, o da makinede yaşar ve iş bitince silinir).
- [ ] AC-5 — `main`'e birleştirmeden sonra canlı adreste `/blog/ornek-yayinda-yazi` 200 ve yazının başlığıyla açılır; `/blog/ornek-taslak-yazi` ve `/blog/ornek-zamanlanmis-yazi` 404 verir ve sayfada başlıkları geçmez. Kanıt: AC-8'deki denetim komutunun canlı adresle çıktısı.
- [ ] AC-6 — Bir pull request'in ön izleme adresinde örnek yazı görünür; ön izleme ortamının veritabanı canlıdakinden ayrı bir Neon dalıdır (Vercel ortam değişkenlerinin adları ve Neon dal listesi, A-8 biçiminde) ve AC-8 komutu ön izleme adresinde yeşildir.
- [ ] AC-7 — Canlı ve ön izleme derlemesi yayına almadan önce `prisma migrate deploy` çalıştırır; migration başarısız olursa derleme başarısız olur ve önceki dağıtım yayında kalır.
- [ ] AC-8 — Adresi argüman olarak alan tek bir denetim komutu (`npm run smoke -- <adres>`) AC-5'teki üç adresi denetler ve yayımlanmış örnek yazıya ardışık 50 istek atar; hepsi beklendiği gibiyse 0, herhangi biri 5xx, bağlantı hatası ya da beklenmeyen durum kodu verirse sıfır olmayan kodla ve hangi istek olduğunu söyleyen Türkçe bir mesajla çıkar. Komut canlı ve ön izleme adresinde yeşildir; doğrulama komutunun parçası değildir (internete çıkar). Komutun kendisi yerel bir sunucuya karşı otomatik testle korunur.
- [ ] AC-9 — `DATABASE_URL` olmadan `e2e/blog.spec.ts` çalıştırılırsa test, `npm run test:e2e` ile çalıştırılması gerektiğini söyleyen Türkçe bir hatayla durur; `npm run test:e2e` yolu değişmez ve yeşildir.
- [ ] AC-10 — Belgeler güncel: architecture.md (Operations: gerçek kurulum, Node sürümü, bağlantı havuzu sonucu, veri erişimi satırı), testing.md (CI durumu), git.md (`main` koruması artık gerçek); canlı ortamı sıfırdan kurma adımları kimin yaptığıyla birlikte architecture.md Operations altında; `.env.example` yalnız değersiz yer tutucular içerir.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
