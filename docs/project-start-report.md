# Project Start report

Date: 2026-12-08
Mode: lite
Language: chat=tr · docs=tr
Started from: empty folder

## Decisions

| Step | Decision | Written to |
|---|---|---|
| 1 Dil | Sohbet ve belgeler Türkçe | [AGENTS.md](../AGENTS.md), [conventions.md](conventions.md) |
| 2 Ürün | Yönetim paneli + okuma sayfaları (masaüstü ve mobil); tr-TR, Europe/Istanbul; başarı ölçütleri | [product.md](product.md) |
| 3 Terimler ve kurallar | BR-1…BR-12, INV-1…INV-5, taslak olduğu gibi | [domain.md](domain.md) |
| 4 Hassas alanlar | SA-1 Erişim, SA-2 Taslak gizliliği, SA-3 Dosya yükleme | [domain.md](domain.md) |
| 5 Teknoloji | Next.js + PostgreSQL + Prisma + Tailwind | [architecture.md](architecture.md), [0001](decisions/0001-teknoloji-yigini.md) |
| 6 Sürümler ve ortam | Node 26.14 LTS, Next 16.5.1, React 19.3.1, Prisma 7.10.1, PostgreSQL 18.7, npm + sabit sürümler | [architecture.md](architecture.md) |
| 7 Mimari | Modüler monolit, 6 modül, FD-1…FD-4, zamanlayıcısız zamanlanmış yayın | [architecture.md](architecture.md), [0002](decisions/0002-moduler-monolit.md) |
| 8 Kod kuralları | İngilizce kod, Türkçe metin ve adresler, Result kalıbı, UTC + İstanbul, UUIDv7, WCAG 2.2 AA | [conventions.md](conventions.md) |
| 9 Test | Vitest birim + gerçek PostgreSQL entegrasyon + 3 Playwright yolculuğu; `npm run verify` | [testing.md](testing.md) |
| 10 Bilinen tuzaklar | Server Action yetkisi, önbellekten taslak sızıntısı, SVG ile XSS | [conventions.md](conventions.md) |
| 11 Güvenlik | argon2id + TOTP + yedek kodlar, kendi oturum sistemi, kaba kuvvet kilidi, güvenli yükleme hattı | [security.md](security.md), [0003](decisions/0003-kimlik-ve-oturum.md) |
| 12 İşletim | Vercel + Neon + R2 + Resend; depo herkese açık; gece yedeği R2'ye | [architecture.md](architecture.md), [0004](decisions/0004-barindirma.md) |
| 13 Git | Conventional Commits (Türkçe açıklama); küçük değişiklik tek inceleyenli PR | [git.md](git.md) |
| 14 Mod | lite | [AGENTS.md](../AGENTS.md) |

## Written files

- `AGENTS.md` — kısa yol gösterici: özet, mod, dil, kurallar, belgelerin yeri, doğrulama komutu.
- `CLAUDE.md` — `AGENTS.md`'ye yönlendirme.
- `.gitignore` — ortam dosyaları, bağımlılıklar, derleme ve test çıktıları.
- `docs/product.md` — sorun ve kullanıcılar, hedef, ilk sürüm, diller, kapsam dışı, başarı.
- `docs/domain.md` — terimler, iş kuralları, değişmezler, hassas alanlar.
- `docs/architecture.md` — sürümler, makine ihtiyaçları, modüller, iletişim, yasak bağımlılıklar, işletim.
- `docs/conventions.md` — dil, isimlendirme, hata yönetimi, veri kuralları, arayüz, araçlar, bilinen tuzaklar.
- `docs/testing.md` — doğrulama komutunun planlanmış adımları, katmanlar, tekrarlanabilirlik.
- `docs/security.md` — sırlar, kimlik ve erişim, girdi ve çıktı, bağımlılıklar, veri.
- `docs/git.md` — dallar, commit kuralı, küçük değişiklikler, pull request'ler.
- `docs/process.md` — süreç ve kapılar (şablondan, değiştirilmeden).
- `docs/roadmap.md` — P-1…P-9.
- `docs/implementation-plan.md` — yaklaşım, P-1 iş paketleri, riskler, yeniden planlama.
- `docs/decisions/README.md`, `docs/decisions/TEMPLATE.md`, `docs/decisions/0001…0004` — karar kayıtları.
- `specs/README.md`, `specs/TEMPLATE.md`, `specs/TEMPLATE-mini.md`, `specs/plans/TEMPLATE.md`, `specs/active/README.md`, `specs/done/README.md` — spec yapısı.
- `specs/backlog.md` — B-1…B-9 aşamalar, B-10…B-14 iş paketleri, B-15…B-20 ertelenen kararlar.
- `docs/project-start-report.md` — bu rapor.

Klasör boştu; var olan hiçbir dosyaya dokunulmadı.

## Assumptions

- Yük günde birkaç bin ziyaret; çok daha yüksekse Neon ve Vercel ücretsiz sınırları yeniden değerlendirilir.
- Kabul edilen paket lisansları MIT, Apache-2.0, BSD, ISC; diğerleri sorulur. Değişirse security.md güncellenir.
- Şifre en az 12 karakter; Ayarlar'daki 30 saniyelik otomatik taslak kaydı sabit. Değişirse ilgili spec'te karar verilir.
- Sitenin ve medyanın alan adı henüz belli değil; P-9'da kesinleşir.
- Backlog'daki "deferred by" alanına git ayarlarındaki ad (Abdulbaki Imsal) yazıldı.

## Open decisions

- Editör kütüphanesi — öneri: P-6 başında Tiptap ile deneme — B-15 in specs/backlog.md
- Uptime izleme servisi — öneri: P-9'da ücretsiz katmanlı bir servis — B-16 in specs/backlog.md
- Vercel Pro'ya geçiş — öneri: herhangi bir gelir başlamadan önce — B-17 in specs/backlog.md
- 2. sürüm: arama ve iletişim formu — öneri: PostgreSQL tam metin araması, Resend + spam koruması — B-18 in specs/backlog.md
- Ekip arkadaşı başlangıç belgesi ve strict mod değerlendirmesi — öneri: katılırken bu belgelerden kısa rehber — B-19 in specs/backlog.md
- Tasarım eksikleri (Haberler durum ekranları, tablet, boş hâller) — öneri: ilgili spec yazılırken Figma'ya eklenmesi — B-20 in specs/backlog.md
- TypeScript sürümü — öneri: Next 16.5.1 şablonunun getirdiği sürüme sabitlemek — B-10'da (implementation-plan.md, Risks)

## This machine

- Node.js 26+ — yok (v22.23.3) — `node -e "process.exit(+process.versions.node.split('.')[0] < 26 ? 1 : 0)"` — karar: geliştirici Node 26'yı kuracak.
- Çalışan Docker — kurulu ama çalışmıyor — `docker info` — karar: geliştirme sırasında Docker Desktop açık tutulacak.
- Docker Compose — var (v5.5.1) — `docker compose version`.
- Git — var (2.53.0) — `git --version`.

## Remote and CI

Uzak depo ve CI henüz yok. GitHub'daki herkese açık depoyu geliştirici açacak; GitHub Actions CI P-1'de (B-14) eklenecek. O zamana kadar tam yeşil çalıştırma yerelde yapılır. `chore/project-start` dalı, uzak depo açıldıktan sonra pull request ile geliştirici tarafından incelenip birleştirilir.

## First work

[implementation-plan.md](implementation-plan.md) → B-10 Next.js iskeleti ve araçlar: P-1 yürüyen iskeletinin ilk paketi. Yürüyen iskelet her katmandan geçen ince bir dilimdir; araçları kurar ve doğrulama komutunun planlanmış adımlarını gerçek hâle getirir. Spec'i ANALYZE aşamasında yazılacak.

## Phases

[roadmap.md](roadmap.md)

1. P-1 Yürüyen iskelet — needs none — B-1
2. P-2 Tasarım sistemi — needs P-1 — B-2
3. P-3 Güvenli erişim — needs P-2 — B-3
4. P-4 Kategoriler & Etiketler — needs P-3 — B-4
5. P-5 Medya — needs P-3 — B-5
6. P-6 Bloglar ve Haberler — needs P-4, P-5 — B-6
7. P-7 Yazarlar, Ayarlar, Gösterge Paneli — needs P-6 — B-7
8. P-8 Ziyaretçi sayfaları — needs P-2, P-6 — B-8
9. P-9 Yayına hazırlık — needs P-8 — B-9

Next: /new-feature "B-10 Next.js iskeleti ve araçlar (P-1 yürüyen iskelet)"
