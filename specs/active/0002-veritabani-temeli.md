# Spec 0002 — Veritabanı temeli ve örnek içerik

Status: In progress
Mode: lite
Plan: specs/plans/0002-plan.md
Sensitive area: none
Self-check: done

Backlog: B-11 (P-1 — Yürüyen iskelet)

## Intent

Geliştiriciler kendi makinelerinde tek komutla bir veritabanı başlatıp içine örnek içerik yükleyebilmeli; doğrulama komutu da kodun veritabanıyla birlikte çalıştığını, geliştiricinin verisine dokunmadan kendi geçici veritabanında kanıtlamalı. Bu iş, içerik için en küçük veri modelini (tür, durum, başlık, slug, yayın tarihi), örnek veriyi ve ilk entegrasyon testini getirir. Bilerek yapılmayanlar: içeriği okuyan ziyaretçi sorguları ve sayfası (B-12), içerik kurallarının tamamı (özet, kategori, yazar, kapak — P-4…P-6), canlı veritabanı ve CI (B-14).

## Requirements

- R-1 — Geliştirici tek komutla yerel bir veritabanı başlatır ve durdurur; veri, durdurup yeniden başlatınca korunur.
- R-2 — Geliştirici tek komutla veritabanı yapısını günceller ve tek komutla örnek içerik yükler.
- R-3 — Örnek içerik üç kayıttır: bir Yayında (yayın tarihi geçmişte), bir Taslak (yayın tarihi yok), bir Zamanlanmış (yayın tarihi gelecekte). Örnek yükleme tekrar çalıştırılınca kayıtlar çoğalmaz.
- R-4 — Aynı türde aynı slug ile ikinci bir içerik kaydedilemez; farklı türlerde aynı slug olabilir (INV-3'ün benzersizlik kısmı).
- R-5 — Her içeriğin kimliği zamana göre sıralanabilir bir UUID'dir ve veritabanı tarafından üretilir.
- R-6 — Doğrulama komutu, entegrasyon testlerini kendi başlattığı geçici bir veritabanında çalıştırır, bitince onu kaldırır; geliştiricinin yerel veritabanını değiştirmez.
- R-7 — Docker çalışmıyorsa doğrulama komutu Docker'ın gerektiğini söyleyen bir hatayla durur.
- R-8 — Veritabanı bağlantı bilgisi koda yazılmaz; yerel bir ortam dosyasından okunur ve depoda değersiz bir örnek dosya bulunur.

## User experience

none — no user interface (geliştirici komutları; arayüz B-12'de).

## Constraints and out of scope

- Teknoloji ve sürümler [architecture.md](../../docs/architecture.md)'de karar verildi: PostgreSQL 18.7 (yerelde Docker), Prisma 7.10.1, Vitest (entegrasyon). Veri kuralları [conventions.md](../../docs/conventions.md)'de: zaman UTC (`timestamptz`), kimlik UUIDv7 (`uuidv7()`), tablo ve kolon adları `snake_case`, sabit listeler veritabanı enum'u (`PostType`, `PostStatus`).
- Kapsam dışı: `content` modülünün dışa açık fonksiyonları ve `/blog/[slug]` (B-12); slug biçim denetimi ve yayımlama ön koşulları (BR-3, INV-1…INV-3'ün geri kalanı — P-6); birim testleri (B-12); canlı Neon bağlantısı, CI ve `npm audit` adımı (B-14).

**Varsayımlar** (lite mod, hassas alan dışı; her biri öneridir):

- A-1 — Model yalnız şu alanları taşır: kimlik, tür, durum, başlık, slug, yayın tarihi, oluşturma ve güncelleme zamanı. Öneri: diğer alanlar onları kullanan spec'lerle gelsin.
- A-2 — Veritabanı düzeyinde şimdilik yalnız (tür, slug) benzersizliği konur. Öneri: diğer değişmezler içerik kurallarıyla birlikte P-6'da, testleriyle.
- A-3 — Örnek içerik uydurma Türkçe metindir; gerçek kişi verisi, e-posta ya da şifre içermez (depo herkese açık).
- A-4 — Doğrulama komutunun birim testi adımı bu işte eklenmez; ilk birim testi B-12'de gelir.
- A-5 — Yerel veritabanı yalnız `localhost`'tan erişilebilir; varsayılan port 5432, ortam dosyasından değiştirilebilir.
- A-6 — Yerel veritabanının şifresi yalnız geliştirme içindir ve değersiz örnek dosyada yer tutucudur; gerçek değer `.env.local`'da durur.
- A-7 — Örnek içeriğin tarihleri yükleme anına göre hesaplanır: Yayında için 1 gün önce, Zamanlanmış için 7 gün sonra. Örnek yükleme "şimdi"yi dışarıdan alır; testler sabit bir an verir ([testing.md](../../docs/testing.md), Determinism).
- A-8 — Docker Compose dosyası veritabanı adını, kullanıcısını ve şifresini `.env.local`'dan okur; depodaki hiçbir dosyada gerçek şifre yoktur.

## Acceptance criteria

- [ ] AC-1 — Docker açıkken `npm run db:up` yerel PostgreSQL 18.7'yi başlatır ve 0 ile çıkar; `npm run db:down` durdurur. Durdurup yeniden başlatınca önceden yüklenmiş örnek içerik yerinde durur.
- [ ] AC-2 — Boş bir yerel veritabanında `npm run db:migrate` ardından `npm run db:seed` çalıştırılınca `posts` tablosunda üçü de Blog türünde tam üç kayıt olur: bir Yayında (yayın tarihi yükleme anından 1 gün önce), bir Taslak (yayın tarihi boş), bir Zamanlanmış (yayın tarihi yükleme anından 7 gün sonra).
- [ ] AC-3 — `npm run db:seed` ikinci kez çalıştırılınca kayıt sayısı üç kalır.
- [ ] AC-4 — Aynı tür ve aynı slug ile ikinci bir içerik eklemek veritabanı hatasıyla reddedilir; aynı slug farklı türle eklenebilir. Entegrasyon testiyle kanıtlanır.
- [ ] AC-5 — Eklenen bir içeriğin kimliği, uygulama vermeden veritabanının ürettiği bir UUIDv7'dir (sürüm alanı 7). Entegrasyon testiyle kanıtlanır.
- [ ] AC-6 — Yayın, oluşturma ve güncelleme zamanları saat dilimli (`timestamptz`) kolonlarda saklanır. Entegrasyon testiyle (ya da şema denetimiyle) kanıtlanır.
- [ ] AC-7 — `npm run verify` tip kontrolü, lint ve biçimden sonra, derlemeden önce bir entegrasyon testi adımı çalıştırır; bu adım geçici bir PostgreSQL 18.7 başlatır, yapıyı uygular, testleri çalıştırır ve bitince geçici veritabanını kaldırır. Çalıştırmadan sonra bu adımdan kalan kapsayıcı yoktur ve yerel geliştirme veritabanındaki kayıtlar değişmemiştir.
- [ ] AC-8 — Örnek içeriği sabit bir "şimdi" ile yükleyip okuyan entegrasyon testi, üç kaydın türlerini, durumlarını ve yayın tarihlerinin AC-2'deki gibi olduğunu doğrular; test bilerek bozulduğunda `npm run verify` sıfır olmayan kodla çıkar.
- [ ] AC-9 — Docker çalışmıyorken `npm run verify` entegrasyon adımında sıfır olmayan kodla ve Docker'ın gerektiğini söyleyen bir mesajla durur.
- [ ] AC-10 — Bağlantı bilgisi `.env.local`'dan okunur (git dışında); depoda değeri olmayan bir `.env.example` vardır; kaynak kodda ve Docker Compose dosyasında bağlantı adresi ya da şifre yoktur.

## Definition of done

- [ ] Every criterion has a proof: a test name and the command that runs it
- [ ] The verification command is green (full run)
- [ ] Independent review done and every finding triaged
- [ ] Documents and decision records updated where the work changed them
- [ ] Spec moved to `specs/done/` with `Status: Shipped`
