# Devir belgesi — rootandadmin

Bu belge projeyi devralan iki kişi için yazıldı: **Baki** (Abdulbaki İmsal, depo sahibi) ve **Buğra** (Buğra Gedik). Buradan sonra iş iki kişi ve iki Claude oturumuyla yürüyecek. Kim neyi yapacak, hangi dosya kimin: [ekip-plani.md](ekip-plani.md). Çalışma sözleşmesinin gerekçesi: [decisions/0005](decisions/0005-iki-kisilik-calisma.md).

Tarih: 2026-12-20. Bu belge bir başlangıç rehberidir; kuralların asıl yeri her bölümde bağlantısı verilen belgelerdir. Bir çelişki görürseniz asıl belge geçerlidir ve bu belge düzeltilir.

---

## 1. Proje bir paragrafta

Siber güvenlik, yapay zekâ ve yazılım üzerine derinlemesine blog yazıları ve kısa haberlerin yayımlandığı Türkçe bir site, ve iki yazarın içeriği yönettiği bir yönetim paneli. Tek bir Next.js uygulaması: ziyaretçi sayfaları `app/(site)`, panel `app/(admin)` (adres `/yonetim`), iş mantığı `src/modules/` altındaki modüllerde. Veritabanı PostgreSQL (yerelde Docker, canlıda Neon), erişim Prisma ile. Tasarımın kaynağı Figma dosyası `eJ6XcbR6YJzbzIbxjsI79S`. Ayrıntı: [product.md](product.md), [domain.md](domain.md), [architecture.md](architecture.md).

## 2. Bugün nerede duruyoruz

| Aşama | Durum | Kanıt |
|---|---|---|
| P-1 Yürüyen iskelet | ✅ Bitti (2026-12-09) | spec 0001–0005 (`specs/done/`) |
| P-2 Tasarım sistemi | 🔄 1/5 — B-30 temeller bitti | spec 0006 |
| P-3 … P-9 | Planlandı | [ekip-plani.md](ekip-plani.md) |

Yayında olanlar:

- **Canlı site:** https://rootandadminv1.vercel.app — bugün yalnız örnek bir yazı sayfası var: `/blog/ornek-yayinda-yazi`. Figma'nın koyu teması ve Inter/JetBrains Mono yazı tipleri uygulanmış.
- **Bileşen sayfası:** yerelde `npm run dev` → http://localhost:3000/gelistirme/bilesenler (canlıda 404, bilerek).
- **CI:** her PR'da GitHub Actions `npm run verify`; kırmızıyken `main`'e birleştirilemez.
- **Ön izleme:** her PR kendi Vercel adresini ve canlıdan kopyalanmış ayrı bir Neon veritabanı dalını alır.

Biten işlerin özeti (ayrıntılar her spec'in planındaki "Build evidence" bölümünde):

| Spec | Ne geldi |
|---|---|
| 0001 | Next.js 16.5.1 iskeleti, TypeScript strict, ESLint, Prettier, Tailwind 4, `npm run verify` |
| 0002 | Docker'da PostgreSQL 18.7, Prisma 7.10.1, `Post` modeli, örnek veri |
| 0003 | `/blog/[slug]`: yalnız yayımlanmış ve zamanı gelmiş yazı görünür, gerisi 404 (SA-2'nin ilk dilimi) |
| 0004 | Mimari sınırlar (FD-1…FD-4) `npm run arch` ile otomatik denetleniyor |
| 0005 | GitHub Actions CI, Vercel + Neon, `main` koruması, `npm run smoke -- <adres>` canlı denetimi |
| 0006 | Figma'nın renk, yazı, boşluk, köşe değerleri `app/theme.css`'te; ham renk yasağı; bileşen sayfası; axe erişilebilirlik denetimi |

## 3. Hesaplar ve erişim

| Servis | Kimde | Buğra'nın ihtiyacı | Not |
|---|---|---|---|
| GitHub `bakimsal/rootandadminv1` (herkese açık) | Baki (sahip) | **Collaborator (Write)** — Baki ekler: Settings → Collaborators | `main` korumalı; doğrudan push yok |
| Vercel (Hobby, ekip `rootadmin`) | Baki | Yok. Ön izleme adresleri Vercel girişi ister; Buğra'ya PR'ın ön izlemesini Baki Vercel'in "Share" bağlantısıyla açar ya da Buğra kendi değişikliğini yerelde görür | Hobby planda ekip üyesi eklenemez ([0004](decisions/0004-barindirma.md)) |
| Neon (Free, proje `rootandadmin`, Frankfurt) | Baki | Yok — ön izleme dalları otomatik açılıp silinir | Free plan: 10 dal sınırı |
| Figma `eJ6XcbR6YJzbzIbxjsI79S` | Baki | **Düzenleme ya da görüntüleme erişimi** — Baki paylaşır | Değişken değişikliği koda kendi spec'iyle girer |
| Yapay zekâ aracı | Baki: Claude Code; Buğra: Google AI Pro (Gemini) | Kendi hesabı; kurulum bölüm 5 | Bkz. bölüm 8 |

Gizli bilgiler: depo herkese açık. Hiçbir şifre, bağlantı adresi, anahtar ya da günlük çıktısı depoya, PR açıklamasına ya da sohbete girmez ([security.md](security.md)). Canlı anahtarlar yalnız Vercel'de; tek istisna, iki adımlı doğrulamanın ana anahtarıdır (`TWO_FACTOR_KEY`): Baki'nin şifre yöneticisinde de durur (spec 0110); yereldekiler yalnız `.env.local`'de (git dışı).

## 4. Depo haritası

```
app/
  (site)/blog/[slug]/      ziyaretçi sayfası (FD-1: modüllere yalnız public.ts ile)
  gelistirme/bilesenler/   yalnız geliştirmede açılan bileşen sayfası
  layout.tsx, globals.css  kök düzen, yazı tipleri, temel görünüm
  theme.css                tasarım değerlerinin TEK tanım yeri (ham renk yalnız burada)
design/figma-tokens.json   Figma'dan alınan değerler (test theme.css'i bununla karşılaştırır)
src/
  modules/content/         içerik modülü (visibility.ts = görünürlük kuralının tek yeri, SA-2)
  modules/db/              Prisma istemcisinin tek giriş noktası (FD-2)
  lib/                     modüle ait olmayan küçük yardımcılar
prisma/                    schema/ (modül başına bir dosya), migration'lar, örnek veri (seed.ts)
scripts/                   denetim betikleri (client-files, raw-colors, smoke)
test/                      mimari, araç, yapılandırma ve entegrasyon testleri
e2e/                       Playwright uçtan uca testleri
docs/                      kurallar ve kararlar (bu belge dahil)
specs/                     spec'ler (active/done), planlar, backlog
.github/workflows/ci.yml   CI
```

## 5. Makineyi kurmak (Buğra için adım adım)

Gerekenler: Windows/macOS/Linux, **Node.js 26** (tam sürüm `.nvmrc`'de: 26.14.0), **Docker Desktop** (çalışır durumda), **Git**, **GitHub CLI** (`gh`, isteğe bağlı ama önerilir).

1. Node 26: nvm (Windows'ta nvm-windows) ile `nvm install 26.14.0` ve `nvm use 26.14.0`. Denetim: `node -v` → `v26.14.0`.
2. Depoyu klonla: `git clone https://github.com/bakimsal/rootandadminv1.git` ve klasöre gir.
3. `.env.example`'ı `.env.local` olarak kopyala; `POSTGRES_PASSWORD`'e rastgele bir şifre yaz ve `DATABASE_URL`'deki `<şifre>`'yi aynı şifreyle değiştir. Bu dosya git'e girmez.
4. `npm ci` — bağımlılıklar ve Prisma istemcisi kurulur. npm bazı paketlerin kurulum betiklerine izin sorarsa `package.json`'daki `allowScripts` listesi geçerlidir.
5. `npx playwright install chromium` — uçtan uca testler için tarayıcı.
6. `npm run db:up` — yerel PostgreSQL (Docker). `npm run db:migrate` — şema. `npm run db:seed` — örnek yazılar.
7. `npm run dev` → http://localhost:3000/blog/ornek-yayinda-yazi ve http://localhost:3000/gelistirme/bilesenler açılmalı.
8. `npm run verify` — tam doğrulama (yaklaşık 3–5 dakika). **Yeşil olmalı.** Olmuyorsa bölüm 11.
9. Yapay zekâ aracını kur ve depoda ilk oturumu aç (bölüm 8). Buğra: Gemini, `GEMINI.md`'yi okumalı.

## 6. Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusu (3000) |
| `npm run verify` | **Tek doğruluk ölçütü**: tip → lint → biçim → mimari + ham renk → birim → entegrasyon → derleme → uçtan uca |
| `npm run verify:fast` | İlk beş adım (Docker gerektirmez), hızlı döngü |
| `npm run arch` | Mimari sınırlar (FD-1…FD-4), istemci dosya adı, ham renk denetimi |
| `npm run lanes` | Şerit denetimi: dalın yalnız kendi dosyalarını değiştiriyor mu (`verify`'ın parçası; dal adı şeridi belirler, [git.md](git.md)) |
| `npm run test:unit` / `test:int` / `test:e2e` | Katman katman testler (int ve e2e Docker ister; kendi geçici veritabanlarını açıp kapatır, yerel veritabanına dokunmaz) |
| `npm run format` | Prettier ile biçimle |
| `npm run db:up` / `db:down` / `db:migrate` / `db:seed` | Yerel veritabanı |
| `npm run smoke -- <adres>` | Canlı ya da ön izleme sağlık denetimi (internete çıkar, `verify`'da değil) |

## 7. Süreç: bir iş nasıl biter

Kurallar: [process.md](process.md) ve [AGENTS.md](../AGENTS.md). Mod **lite**. Bir iş paketi şu kapılardan geçer, her kapı bir insan kararıdır:

1. **ANALYZE** → spec (`specs/active/NNNN-…md`) → **Kapı: spec onayı.**
2. **PLAN** → `specs/plans/NNNN-plan.md` (dosyalar, adımlar, riskler, ölçüt↔kanıt) → **Kapı: plan onayı** (onaylayanın adı ve tarih plana yazılır).
3. **BUILD** → her adım bir commit, her commit `npm run verify` yeşilken. Plandan sapma işi durdurur → plana "Amendment" yazılıp onaylanır.
4. **REVIEW** → yapan değil, **başkası** inceler (salt okunur). İki kişilik düzende bu **diğer kişi** ya da onun başlattığı ayrı bir Claude oturumudur ([ekip-plani.md](ekip-plani.md), Süreç).
5. **Kapı: triyaj** → her bulgu: real / noise / defer / investigate. Real bulgular düzeltme turunda (`[plan NNNN/fix-N]`) kapanır; Medium ve üstü düzeltildiyse yeniden inceleme.
6. **VERIFY** → yine yapan değil: her kabul ölçütü bir kanıta bağlanır.
7. **Kapı: ship** → spec `specs/done/`'a `Status: Shipped`; PR açılır, CI yeşil ve **diğer kişinin onayıyla** birleştirilir.

Hassas alanlarda (SA-1 erişim, SA-2 taslak gizliliği, SA-3 dosya yükleme) ek kurallar: netleştirme soruları spec'ten önce sorulur, her ölçüt bir kez bilerek bozularak kanıtlanır, VERIFY ayrı oturumda yapılır ([process.md](process.md), Sensitive areas).

## 8. Yapay zekâ ile çalışmak (Claude ve Gemini)

Baki Claude Code ile, Buğra Google AI Pro (Gemini) ile çalışır. Kurallar araçtan bağımsızdır: hepsi depodaki belgelerde yazılı ve en önemlileri makineyle denetlenir (`npm run verify`, CI, `main` koruması, T-0'dan sonra şerit denetimi). Hangi araç kod yazarsa yazsın kural dışı bir değişiklik kırmızıya döner.

### Claude (Baki)


- Projede `AGENTS.md` ve `CLAUDE.md` var; Claude Code bunları kendisi okur. İlk mesajda "AGENTS.md ve docs/devir.md'yi oku" demek yeterlidir.
- Süreç komutları (`/new-feature`, `/feature-plan`, `/feature-build`, `/feature-review`, `/feature-verify`, `/change-request`, `/fix-bug`) Baki'nin makinesindeki **Brain** beceri deposundan geliyor. Buğra'da bu beceriler yoksa iki yol var: (a) Baki Brain deposunu paylaşır ve Buğra aynı şekilde kurar (önerilen; komutlar ve `workspace.py` denetimi aynı çalışır), (b) Claude'a "docs/process.md'deki ANALYZE aşamasını uygula" gibi aşamayı adıyla söylenir — process.md her aşamayı elle uygulanabilecek kadar ayrıntılı yazar.
- **Commit ve PR'lara imza satırı yok:** `Co-Authored-By: Claude …` ya da "Generated with Claude Code" satırı eklenmez ([git.md](git.md)). Claude Code'un ayarlarında bu imza satırını kapatma seçeneği de var (kendi makinenizde `/config` ya da `~/.claude/settings.json`); kapatılmasa bile kural git.md'de yazılı olduğu için Claude ona uyar.
- Claude'a hiçbir zaman şifre, bağlantı adresi ya da anahtar yapıştırmayın. Gereken yerde komut `Read-Host` ile sizin terminalinizde sorar (0005'te canlı veriyi böyle yükledik).
- Claude bir kapıda durup soru sorduğunda karar sizindir; "kendi önerinle devam et" demek önerilen seçeneklerin hepsini kabul etmektir ve plana öyle yazılır.

### Gemini (Buğra)

- **Kuralları okuması:** depoda `GEMINI.md` var; `AGENTS.md`'yi içe aktarır ve okunacak belgeleri sayar. Gemini CLI bu dosyayı kendiliğinden okur. Başka bir Google aracı kullanılıyorsa (IDE eklentisi vb.) ve dosyayı kendiliğinden okumuyorsa, oturumun ilk mesajı: "AGENTS.md, docs/process.md, docs/git.md, docs/ekip-plani.md ve docs/devir.md'yi oku; kurallarına uy."
- **Süreç komutları yok:** `/new-feature`, `/feature-review` gibi komutlar Claude'a özeldir. Aşamayı adıyla söyle; [process.md](process.md) her aşamayı elle uygulanacak kadar ayrıntılı yazar. Örnekler:
  - "docs/process.md'deki ANALYZE aşamasını B-46 için uygula; spec numarası 0200, şablon specs/TEMPLATE.md, hassas alan SA-3 (netleştirme sorularını spec'ten önce sor)."
  - "0200 için PLAN aşamasını uygula; şablon specs/plans/TEMPLATE.md; kod yazma."
  - "Onaylanan 0200 planının 1. adımını uygula; commit'ten önce `npm run verify` yeşil olmalı; commit mesajı docs/git.md'ye göre, imza satırı yok."
  - "Baki'nin 0102 dalını REVIEW et: salt okunur, hiçbir dosyayı değiştirme, bulguları önem sırasıyla dosya:satır ve öneriyle raporla."
- **Kapı kayıtları dosyadadır:** spec'in `Status:` satırı, planın `Approved by / on:` satırı, triyaj tablosu. Araç farklı olsa da ikinizin kayıtları aynı biçimde görünür; Gemini bir kapıyı kendi başına geçmemeli — her kapıda durup sana sormasını açıkça iste.
- **Brain denetimi (`workspace.py`) yok:** aynı türden denetimleri CI ve inceleme yapar. Ship'ten önce spec'in ve planın alanlarını (Status, onay satırı, kanıt tablosu) gözle kontrol et.
- **İmza satırı:** commit ve PR'lara yapay zekâ imzası eklenmez ([git.md](git.md)). İlk PR'da commit mesajlarına bir göz at.
- **İnceleme:** Buğra'nın PR'larını Baki'nin Claude'u, Baki'ninkileri Buğra'nın Gemini'si inceler. Farklı modeller farklı şeyleri yakalar; bağımsızlık güçlenir.
- **Figma:** tasarımı okumak için Figma'nın kendi MCP sunucusu Gemini CLI'ye de eklenebilir; olmazsa Figma'dan ekran görüntüsü ve "Dev Mode" değerleri elle verilir. Değer kaynağı her durumda `design/figma-tokens.json` ve `app/theme.css`'tir.

## 9. Kurallar — en sık lazım olanlar

- **Modül sınırları:** sayfalar modüllere yalnız `src/modules/<modül>/index.ts` (panel) ya da `public.ts` (ziyaretçi, FD-1) ile erişir; bir modül başka modülün iç dosyasını içe aktarmaz (FD-3); Prisma yalnız `src/modules/db` içinden (FD-2); `"use client"` dosyası `*.client.tsx` adını taşır ve modül içe aktarmaz (FD-4). Hepsi `npm run arch`'ta denetlenir.
- **Tasarım:** renkler ve yazı stilleri yalnız `app/theme.css`'teki değişkenlerden (`bg-bg-base`, `text-text-primary`, `text-h2`, `rounded-card` …); ham renk yazmak `verify`'ı kırmızıya çevirir. Figma değişkeni değişirse: `design/figma-tokens.json` → `app/theme.css` → test ([conventions.md](conventions.md), User interface).
- **Görünürlük (SA-2):** ziyaretçiye giden her sorgu `content/visibility.ts`'teki kuraldan geçer. Bu dosyayı değiştiren iş hassas alandır.
- **Migration'lar yalnız ekleme yönündedir** (önce ekle, kodu taşı, sonra kaldır); canlıya `vercel-build` uygular, geri dönüş Vercel "Instant Rollback".
- **Testler zayıflatılmaz, atlanmaz, silinmez.** Kırmızı test bir bulgudur.
- **Commit:** `<tür>(<kapsam>): <Türkçe açıklama> [plan NNNN/adım]`; yalnız adıyla dosya stage'lenir; `verify` yeşil değilse commit yok ([git.md](git.md)).

## 10. Açık kararlar ve bekleyenler (backlog'dan)

| # | Konu | Ne zaman | Kimde |
|---|---|---|---|
| B-35 | `text/muted` kontrastı: Figma'da `#848a98` yapıldı (2026-12-17); kodda hâlâ `#6b7280` | B-31'in ilk adımı | Baki |
| B-15 | Editör kütüphanesi (öneri: Tiptap, içerik JSON) | B-50 başında | Buğra |
| B-16 | Uptime izleme servisi | B-54 | Buğra |
| B-27 | Türkçe 404/500 sayfaları (iki 404 başlığını da birleştirecek) | B-48 | Buğra |
| B-28 | FD-1/FD-4 dolaylı içe aktarmalar | P-2 içinde, gerekirse | Ortak (sözleşme değişikliği) |
| B-29 | Canlıdaki örnek verinin silinmesi, `DATABASE_URL`'in "Sensitive" yapılması | B-45 | Baki |
| B-36 | Ham renk denetiminin kalan açıkları (`[color:red]`, `shadow-[…red]`) | B-31 | Baki |
| B-17 | Gelir başlarsa Vercel Pro | — | Baki |
| B-18 | Arama ve iletişim formu (2. sürüm) | — | — |

Tam liste: [specs/backlog.md](../specs/backlog.md).

## 11. Bildiğimiz tuzaklar ve çözümleri

| Belirti | Neden | Çözüm |
|---|---|---|
| `npm error EBADENGINE` | Node sürümü `engines` aralığı dışında | `nvm use 26.14.0` |
| Entegrasyon/uçtan uca test "Docker gerektirir" diyor | Docker Desktop kapalı | Docker'ı aç; testler kendi geçici veritabanını açar |
| `next dev` `AGENTS.md`'ye blok ekliyor | Next'in ajan kuralları | Kapatıldı (`next.config.ts`: `agentRules: false`); yine olursa değişikliği geri al |
| Bileşen sayfasında bir renk kutusu boş | Tailwind kullanılmayan değişkeni yazmaz | `@theme static` (yapıldı); yeni değişken `theme.css`'e eklenince test bunu yakalar |
| Ön izleme derlemesi "Connection url is empty" | Neon dalı yokken derleme | PR'ı yeniden dağıt; entegrasyon dalı açar |
| Uçtan uca testte 404 başlığı tutmuyor | Next'in iki 404 yolu farklı başlık verir | B-27'de tek `not-found.tsx` ile çözülecek; şimdilik sayfa içi 404'lerle karşılaştır |
| `verify` kırmızıyken commit | Zincirde pipe çıkış kodunu yutuyor | `if npm run verify; then git commit …; fi` biçimi; pipe yok |
| PowerShell yerine cmd açık | `$env:` komutları çalışmaz | Satır başında `PS` yoksa önce `powershell` yaz |
| `Şerit — …` hatası | Dal başkasının ya da ortak bir dosyayı değiştirmiş, dosya sahipsiz ya da dal adı kalıba uymuyor | Mesaj dosyayı, sahibini ve yolu söyler; `origin/main` eskiyse `git fetch` |

Daha fazlası: [conventions.md](conventions.md), Known traps.

## 12. İlk gün

- **Baki:** Buğra'yı GitHub'a Collaborator ve Figma'ya ekle; `main` korumasında onay sayısını 1 yap ([ekip-plani.md](ekip-plani.md), Kurulum); T-0'ı (spec 0007) başlat.
- **Buğra:** bölüm 5'i bitir, `npm run verify` yeşil; Gemini'nin `GEMINI.md`'yi okuduğunu ilk mesajda "hangi kuralları biliyorsun?" diye sorarak denetle; bu belgeyi, [ekip-plani.md](ekip-plani.md)'yi ve [AGENTS.md](../AGENTS.md)'yi oku; ilk işin B-46 (medya çekirdeği) spec'ini yaz.
- **İkiniz:** 15 dakika: şerit dosya haritası ve sözleşmeler (K-1…K-14) üzerinden geçin; itiraz varsa T-0 birleşmeden söyleyin — sonra sözleşme değişikliği ikinizin onayını ister.
