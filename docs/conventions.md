# Conventions

## Language

- Chat (interviews, sessions, agent messages): tr
- Documents (docs/, specs, plans, decision records, reports): tr
- Always English: headings, and every field name and value listed in docs/process.md (Fields).
- Identifiers in code and user-facing messages: koddaki her ad (değişken, fonksiyon, tip, dosya, veritabanı tablosu ve kolonu, enum değeri) İngilizce; kullanıcının gördüğü her metin (arayüz, doğrulama ve hata mesajları, e-postalar) ve ziyaretçi/panel adresleri Türkçe (`/blog`, `/haberler`, `/hakkimizda`, `/yonetim`).
  - İstisna (spec 0007 review L-5): şeritler arası sözleşmelerin (K tablosu, [ekip-plani.md](ekip-plani.md)) dışa açık adları ile `src/ui/` bileşenlerinin ve onların dosyalarının adları Türkçedir; Figma'daki bileşen adlarıyla aynı kalırlar. Bunların içindeki kod ve bütün veritabanı adları İngilizcedir. Spec 0007'nin denetim betiğindeki Türkçe adlar olduğu gibi kalır.

## Naming

- Değişken ve fonksiyon: `camelCase`; React bileşeni, tip ve arayüz: `PascalCase`; sabit: `UPPER_SNAKE_CASE`.
- Dosya ve klasör: `kebab-case` (Next.js'in özel dosyaları — `page.tsx`, `layout.tsx` vb. — kendi adlarıyla).
- Prisma modeli `PascalCase` tekil (`Post`), alan `camelCase`; tablo ve kolonlar `@@map`/`@map` ile `snake_case` (`posts`, `published_at`).
- Modül klasörü: `src/modules/<modül>/`, dışa açık giriş `index.ts`; `content` için ayrıca `public.ts`.
- Test dosyası, test ettiği dosyanın yanında `*.test.ts`; entegrasyon testleri `*.int.test.ts`; uçtan uca testler `e2e/`.
- Tarayıcıda çalışan (`"use client"` ile başlayan) dosya: `*.client.ts` / `*.client.tsx` (FD-4; `npm run arch` denetler).

## Error handling

- Modül fonksiyonları beklenen hataları fırlatmaz, `Result` tipiyle döndürür: `{ ok: true, value } | { ok: false, error: { code, message, fields? } }`. `code` İngilizce sabit (`VALIDATION`, `NOT_FOUND`, `CONFLICT`, `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMITED`), `message` kullanıcıya gösterilebilecek Türkçe metin.
- Beklenmeyen hatalar (veritabanı kopması, programcı hatası) fırlatılır; Next.js hata sınırı (`error.tsx`) genel bir Türkçe mesaj gösterir ve hata ayrıntısı yalnız sunucu günlüğüne yazılır.
- Kullanıcıya hiçbir zaman yığın izi (stack trace), SQL, dosya yolu, iç kimlik ya da bir hesabın var olup olmadığı bilgisi gösterilmez ([security.md](security.md)).

## Data rules

- Zaman: veritabanında UTC (`timestamptz`); ekranda Europe/Istanbul, tr-TR biçimi (`01 Kas 2026`, saat `09:00`). Kod "şimdi"yi doğrudan `new Date()` ile değil, dışarıdan verilen bir saat sağlayıcısıyla alır (testlerde sabitlenir).
- Kimlik: UUIDv7, veritabanında `uuidv7()` ile üretilir. Adreslerde kimlik değil slug kullanılır.
- Sabit listeler: veritabanı enum'u — `PostType` (`BLOG`, `NEWS`), `PostStatus` (`DRAFT`, `SCHEDULED`, `PUBLISHED`), `Severity` (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`).
- Slug: küçük harf; Türkçe harfler sadeleştirilir (ş→s, ğ→g, ı→i, İ→i, ö→o, ü→u, ç→c); harf ve rakam dışı her dizi tek tireye iner; baştaki ve sondaki tireler atılır (INV-3).
- Dosya boyutu bayt olarak tamsayı; ekranda tr-TR biçimiyle (`1,2 MB`).
- Para birimi yok.

## User interface

- Kaynak: Figma dosyası `eJ6XcbR6YJzbzIbxjsI79S`. Görsel kimlik zaten belirlendi: Figma'daki `rootandadmin` değişken koleksiyonu (`bg/*`, `border/*`, `accent/*`, `text/*`, `status/*`) CSS değişkenlerine birebir aktarılır ve Tailwind teması bu değişkenleri kullanır; bileşenlerde ham renk kodu yazılmaz. Fontlar Inter ve JetBrains Mono.
- Tasarım değerleri (spec 0006): tek tanım yeri `app/theme.css`. Adlar Figma'dan türetilir, `/` ve boşluk `-` olur: `bg/base` → `--color-bg-base` → `bg-bg-base`; `text/primary` → `text-text-primary`; yazı stilleri `text-display`, `text-h1`…`text-h4`, `text-body-large`, `text-body`, `text-small`, `text-caption` (Caption `font-mono` ve `uppercase` ile); köşeler `rounded-small/control/card/full`; boşluk Figma ölçeği 4 px tabanının katları (`p-1`…`p-24`). Ham renk değeri (`#…`, `rgb(…)`, `hsl(…)`, `oklch(…)`, `bg-[#…]`) yalnız `app/theme.css`'te yazılır; başka yerde doğrulama durur. Büyük-küçük harf fark etmez (`RGB(…)`) ve keyfi değerde adlandırılmış renk de (`bg-[red]`, `text-[color:white]`, `[color:red]`, `shadow-[0_0_4px_red]`) yakalanır; düz CSS'te adlandırılmış renk (`color: white`) denetlenmez, kullanılmaz. Yalnız onaltılık harflerden (a–f) oluşan çapa adı (`#bad`, `#cafe`) ve yorumda `#108` gibi değerler renk sayılır; çapa adlarını Türkçe kelimelerle ver (spec 0006, review L-2).
- Etkileşim bileşenleri (spec 0100): düğme, bağlantı, ikon düğmesi, form alanı, etiket, filtre, simge ve logo `@/src/ui/etkilesim`'den alınır; ekranlarda yeniden yazılmaz. Örnekleri bileşen sayfasındadır. Hiçbiri `"use client"` değildir: olay (`onClick`, `onChange`) gerekiyorsa çağıran `*.client.tsx` verir. Yeni simge: Figma'dan 20 × 20 SVG olarak dışa aktarılıp `simge-cizimleri.ts`'e eklenir (Lucide paketi kurulmaz: GitHub ve LinkedIn simgeleri artık onda yok); B şeridi A'dan ister.
- Panel sayfası (`app/(admin)/yonetim/(panel)/…`) çerçevenin içinde çizilir: kendi `<main>`'ini ve tek ana başlığını (`<h1>`) kendisi yazar; üst çubuktaki bölüm adı başlık değildir (spec 0101, D-7). Menüdeki bölümler ve adresleri `src/ui/panel/bolumler.ts`'tedir. Görünüm oturum olmadan `/gelistirme/bilesenler#panel=/yonetim/bloglar` adresinde denenir.
- Figma değişince: değerleri yeniden al (`get_variable_defs`, "Design System" sayfasının bütün üst panoları; boşluk ve köşe için "Boşluk ve köşeler" panosu) → `design/figma-tokens.json` → `app/theme.css` → `npm run test:unit` (`tokens.test.ts` ikisini karşılaştırır). Değerler değişikliği kendi spec'iyle girer.
- Her ekranın dört hâli vardır: yükleniyor (iskelet), boş, hata (yeniden deneme seçeneğiyle) ve başarılı (Yönetim/Bildirim bileşeni). Tasarımda çizilmemiş bir hâl, spec'te tanımlanıp Figma'ya eklenir.
- Ekran boyutları: mobil 375, tablet 768, masaüstü 1440 px tasarım genişlikleri; en dar desteklenen genişlik 360 px.
- Erişilebilirlik: WCAG 2.2 AA. Her etkileşimli öğe klavyeyle kullanılabilir, odak görünür, metin–arka plan kontrastı en az 4.5:1.
- Yeni bir arayüz bileşeni önce Figma'daki Design System sayfasında var mı diye bakılarak yazılır; varsa onun varyantları ve adları kullanılır.

## Enforced by tooling

Her biri `npm run verify` içinde bir adımdır ([testing.md](testing.md)).

- TypeScript strict (`tsc --noEmit`): tipler, `any` yasağı.
- ESLint (Next.js kuralları + `@typescript-eslint`): kod kuralları, React hook kuralları, erişilebilirlik kuralları (`jsx-a11y`).
- Prettier: biçim; incelemede biçim tartışılmaz.
- dependency-cruiser: FD-1…FD-4 ([architecture.md](architecture.md)).
- `scripts/check-raw-colors.ts`: ham renk yasağı (`npm run arch` içinde).
- axe (`@axe-core/playwright`): bileşen sayfasında WCAG 2.1 A/AA (uçtan uca testlerde).
- `scripts/check-lanes.ts`: dosya sahipliği (`npm run lanes`; [ekip-plani.md](ekip-plani.md)). Bir kaza önleyicidir, güvenlik duvarı değil: betiğin kendisini değiştiren PR'ı onaylayan kişi görür.
- `test/sozlesme/sozlesmeler.test.ts`: şeritler arası imzalar (`npm run typecheck`).
- `npm audit --audit-level=high`: bilinen yüksek ve kritik açıklar.

## Known traps

- Server Action'lar ve rota işleyicileri herkese açık uç noktalardır; yalnız middleware'e ya da sayfa düzenine (layout) güvenilirse yetki atlanabilir (CVE-2025-29927 middleware atlatması bunun örneğidir) — her Server Action ve rota işleyicisi ilk satırında `requireSession()` çağırır — Next.js belgeleri, "Data Security" / Server Actions; CVE-2025-29927.
- Next.js'in sayfa ve veri önbelleği yanlış kurulursa panel verisini ya da yayımlanmamış içeriği ziyaretçiye sunabilir — panel sayfaları her zaman dinamik çalışır, ziyaretçi sayfaları yalnız `content/public` verisini önbelleğe alır, yayımlama/yayından kaldırma/silme ilgili önbelleği yeniler — Next.js belgeleri, "Caching".
- Kullanıcının yüklediği SVG içine betik gömülebilir ve sitenin kendi adresinden sunulursa kalıcı XSS olur — SVG yüklenirken temizlenir ve dosyalar ayrı bir medya alan adından sunulur — OWASP File Upload Cheat Sheet.
- Tailwind 4 bir tema değişkenini yalnız bir sınıfta kullanılıyorsa CSS'e yazar; `style={{ background: "var(--color-…)" }}` gibi doğrudan kullanılan değişken çıktıda yoksa öğe sessizce renksiz kalır — tema `@theme static` ile tanımlanır ve bileşen sayfasındaki renk kutuları uçtan uca testte hesaplanmış renkle denetlenir — Tailwind CSS belgeleri, "Theme variables"; spec 0006.
- Next.js yerleşimi (`layout.tsx`) sayfadan bağımsız çizer; yalnız sayfa `redirect()` ederse yerleşimin içeriği yine 307 gövdesinde gider — panel yerleşimi `requireSession()`'ı kendisi çağırır, giriş ekranları onun dışındaki `(giris)` grubundadır; `(panel)/loading.tsx`'in metni ise oturumsuz isteğe yine gider, bu yüzden yalnız veri taşımayan genel bir iskelet içerir — spec 0007 review M-1 ve R2-I-1.

## Known traps — Şerit A (Baki)

- `text/muted` düz zeminlerde 4,5:1'i sağlar ama `accent/muted` (üzerine gelme) zemininde 4,06:1'e düşer; axe yalnız sayfanın o anki hâlini ölçtüğü için bunu görmez — üzerine gelmede yazı `text/secondary` olur, her hâlin karşıtlığı uçtan uca testte ölçülür — spec 0100.
- `<dialog>` (`showModal`) odağı içeride tutar ve Esc'yi karşılar ama arkadaki sayfanın kaymasını durdurmaz; ekran genişleyince gizlenen bir düğmeyle açılmış diyalog da açık kalır — çekmece açıkken belgenin `overflow`'u kapatılır, 1024 px'e geçince diyalog kapanır — spec 0101.
- Yapışkan üst çubuk, klavyeyle odaklanan öğeyi örtebilir (WCAG 2.4.11): tarayıcı öğeyi pencerenin başına kaydırır, çubuğu hesaba katmaz — çerçeve, içerikteki her öğeye 72 px `scroll-margin-top` verir; sayfa kendi `scroll-mt-*` sınıfıyla değiştirebilir. İçerikteki yapışkan bir çubuğun ve alçak (yaklaşık 100 px) kaydırmalı kutuların içindeki öğeler `scroll-mt-0` almalıdır, yoksa klavyeyle gezinince sayfa kayar. Aynı pay `<html>`'e `scroll-padding-top` olarak verilmez: üst çubuktaki ve çekmecedeki öğeler odaklanınca arkadaki sayfa sıçrar — spec 0101 review M-1.

- Next.js'in `cookies().delete()`'i `Secure` yazmaz ve tarayıcı `__Host-` önekli çerezi öyle silmez — çerez, yazılırken kullanılan seçeneklerle ve `maxAge: 0` ile boş yazılır — spec 0102.
- Sunucu işlemi `redirect()` ederse tarayıcıdaki çağrı hata (`NEXT_REDIRECT`) fırlatır ve geçiş yumuşaktır: tarayıcının tuttuğu panel sayfaları geri tuşuyla görünebilir — çıkışta bu hata ayrılır ve `window.location.replace` ile tam sayfa geçişi yapılır — spec 0102.
- Yeni panel sayfası, sunucu işlemi ya da rota işleyicisi `await requireSession()`'ı ilk satırda çağırmazsa `koruma.test.ts` kırmızı olur; sarmalayıcı ve yeniden dışa açma da tanınmaz, fonksiyon dosyanın kendisinde yazılır. `not-found` ve `loading` ekranlarının çıktısı oturumsuz yanıta da girer: veri okumazlar (yan dosyadaki bileşenle de), tip için `import type` kullanılır; tarama bunun yalnız bir kısmını görür — spec 0102 (B-100), iki şeridi de bağlar.

## Known traps — Şerit B (Buğra)

- SVG içinde sayısal karakter referanslarıyla veya boşluk/kontrol karakterleriyle gizlenmiş `javascript:`/`data:` bağlantıları, `<!ENTITY>` bildirimleri ya da HTML içine gömülmüş `<svg>` etiketleri gevşek metin süzgeçlerini aşabilir — ayrıştırıcı kök öğenin doğrudan `<svg>` olmasını şart koşar, varlıkları gerçek karaktere çözdükten sonra protokol denetimi yapar ve yalnız izin listesindeki durağan çizim öğelerini sıfırdan üretir — spec 0200.
- Tarayıcılar `fill`, `mask`, `clip-path`, `marker-*` gibi SVG sunum özniteliklerinde de CSS ayrıştırıcısı çalıştırdığı için `u\72l(…)` veya `u/**/rl(…)` kaçışları dış istek başlatabilir; ayrıca birkaç kilobaytlık iç içe `<use>` zinciri (ör. 10 × 9 katman) milyarlarca öğeye genişleyip sekmeyi kilitleyebilir — bütün öznitelik değerlerinde `\` ve `/*` reddedilir, `#kimlik` başvuru döngüleri ve genişletilmiş toplam öğe sayısı `10.000` sınırını aşan SVG'ler kabul edilmez — spec 0200 review M-1, M-2.
- PostgreSQL `@db.Uuid` kolonuna biçimi bozuk bir kimlikle sorgu atmak `22P02` sözdizimi hatası fırlatır; ayrıca birim testlerinde `DATABASE_URL` tanımlı olmayabilir — `K-7` girişleri ve medya servisi veritabanı istemcisini çağırmadan önce `isValidUuid` denetimi yaparak geçersiz kimliklerde hata fırlatmadan `null` / `NOT_FOUND` döner — spec 0200.
- Dosya depoya yazıldıktan sonra veritabanı kaydı hata verirse veya silmede önce veritabanı kaydı silinip depo çağrısı başarısız olursa depoda sahipsiz (yetim) dosya kalır — `uploadMedia` kayıt hatasında yazılan anahtarı depodan geri siler; `deleteMedia` ise önce depo dosyasını silip başarılı olunca veritabanı kaydını kaldırır — spec 0200.
