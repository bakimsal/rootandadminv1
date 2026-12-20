# 0005 · İki kişilik çalışma: şeritler, dosya sahipliği ve sözleşmeler

Status: Accepted
Date: 2026-12-20

## Context

P-1 ve P-2'nin ilk paketi tek kişi (Baki) ve Claude ile yapıldı. Bundan sonra Buğra katılıyor ([B-19](../../specs/backlog.md)). Hedef: işi en kısa sürede bitirmek, iki kişiye eşit bölmek ve iki kişinin aynı anda açık PR'larının dosyalarda çakışmaması. Depo herkese açık, `main` korumalı, mod lite. Süreç her işin bağımsız incelenmesini istiyor (AGENTS.md, kural 3). Baki, sözleşme ve plan kararlarını Claude'un önerisine bıraktı (2026-12-20).

## Decision

İş iki şeride ayrılır: Şerit A (Baki: `auth`, `taxonomy`, `settings`, `content` panel tarafı, etkileşim bileşenleri, panel çatısı) ve Şerit B (Buğra: `media`, `authors`, ziyaretçi sorguları ve sayfaları, editör, önbellek, yönetim ve site bileşenleri). Her dosyanın tek sahibi vardır; şeritlerin birbirine dokunduğu her yer önceden yazılmış bir sözleşmedir (K-1…K-14, [ekip-plani.md](../ekip-plani.md)). Ortak yapılandırma dosyaları T-0'da bir kez ayarlanıp dondurulur; Prisma şeması modül başına dosyaya bölünür ve modüller arası bağlar Prisma ilişkisi değil düz kimlik alanıdır. Spec numaraları şerit başına ayrılır (A: 0100+, B: 0200+). CI, PR'ın değiştirdiği dosyaların dalın şeridinde olduğunu denetler. Her PR'ı diğer kişi inceler ve GitHub'da onaylar; mod lite kalır, hassas alanlarda plan onayı ikisinindir. Commit ve PR'lara Claude imza satırı eklenmez.

## Consequences

- Kolaylaşan: iki kişi aynı anda çalışır, kod dosyalarında birleştirme çakışması olmaz; kim neyin sahibi tartışması bitmiştir; modül sınırları (FD-3) daha da sıkı korunur; bağımsız inceleme doğal olarak diğer kişidir.
- Zorlaşan: sözleşme değişikliği iki kişinin onayını ister; veritabanında modüller arası yabancı anahtar yok, bütünlük modül fonksiyonlarına kalır (testle korunur); bekleme noktalarında (S-1…S-6) bir kişi diğerini bekleyebilir; şerit denetimi ve şema bölünmesi T-0'da bir günlük ek iş getirir.

## Alternatives considered

- Aşamaları sırayla bölmek (biri P-3, diğeri P-4…) — aşamalar birbirine bağlı (P-4/P-5 P-3'ü, P-6 P-4/P-5'i bekler); ikinci kişi uzun süre boşta kalırdı.
- Katmana göre bölmek (biri arka uç, diğeri ön yüz) — her özellik iki kişinin aynı dosyalarına dokunur; çakışma ve bekleme en fazla olurdu.
- Strict moda geçmek — her aşama ayrı oturum ve tam kayıt; iki kişilik küçük ekip için yavaş. Bağımsız inceleme zaten diğer kişiyle sağlanıyor; hassas alanlardaki ek kurallar lite'ta da geçerli.
- Tek Prisma şeması + "yalnız kendi bölümün" kuralı — ilişki alanları iki tarafa birden yazılmak zorunda olduğu için aynı satırlarda çakışma sürerdi; T-0 bölünmesi başarısız olursa geri dönüş yolu budur.

## Revisit when

Ekibe üçüncü kişi katılırsa; bir sözleşme iki kez değişmek zorunda kalırsa; şerit denetimi haftada birden fazla haklı istisna isterse; P-6 sonunda şeritlerin yükü 3 günden fazla açılırsa.
