# 0004 · Barındırma: Vercel + Neon + Cloudflare R2 + Resend, depo herkese açık

Status: Accepted
Date: 2026-12-08

## Context

İlk sürüm için sunucu yönetmeden, düşük maliyetle ve geri dönülebilir bir canlı ortam gerekiyor. İki kişilik ekip birlikte yayına alabilmeli. Servislerin sınırları ve fiyatları 2026-12-08'de kontrol edildi ([architecture.md](../architecture.md), Operations).

## Decision

Uygulama Vercel'de (Hobby, Frankfurt), veritabanı Neon'da (Free, Frankfurt, ön izlemeler için ayrı dal), medya ve yedekler Cloudflare R2'de, e-posta Resend'de (Free). Vercel Hobby gizli depolarda ortak çalışmayı desteklemediği için GitHub deposu herkese açık olur; `main` korunur. Her gece GitHub Actions ile `pg_dump` alınıp R2'de 30 gün saklanır.

## Consequences

- Kolaylaşan: sunucu bakımı yok; her pull request için ön izleme ortamı; anında geri dönüş; sınırlar aşılmadıkça aylık maliyet 0.
- Zorlaşan: kod herkese açık (hiçbir sır, gerçek veri ya da günlük depoya giremez); Hobby yalnız ticari olmayan kullanım içindir; Neon'un ücretsiz geri dönüş geçmişi 6 saat olduğu için gece yedeği ayrıca kurulmalı; veritabanı uykudan uyanırken ilk istek yavaş olabilir; sunucusuz ortamda bağlantı havuzu ayarı gerekir.

## Alternatives considered

- Tek VPS + Docker Compose (Hetzner, ayda ~€6) — tam kontrol ve geliştirmeyle aynı kurulum, ama sunucunun güncelleme ve güvenliği ekibe kalır; fiyat Hetzner'in kendi sayfasından doğrulanamadı.
- Vercel + gizli depo + Pro — kod gizli kalır, ama üye başına aylık ücret.
- Yalnız yerel, barındırma kararı sonra — yayına alma ve yedek ilk sürüm sonuna kadar plansız kalırdı.

## Revisit when

Herhangi bir gelir başlarsa ([B-17](../../specs/backlog.md)); Neon ya da Vercel ücretsiz sınırları aşılırsa; kodun gizli kalması gerekirse.
