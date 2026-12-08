# 0001 · Teknoloji yığını: Next.js + PostgreSQL + Prisma + Tailwind

Status: Accepted
Date: 2026-12-08

## Context

İlk sürüm hem herkese açık okuma sayfalarını hem de özel tasarlanmış bir yönetim panelini içeriyor (Figma `eJ6XcbR6YJzbzIbxjsI79S`). Ekip iki kişi; ikincisi sonra katılacak ve tek bir kod tabanını öğrenmesi yeterli olmalı. Makinede Node.js, Docker ve Python kurulu; PostgreSQL kurulu değil. Barındırma Vercel ([0004](0004-barindirma.md)).

## Decision

TypeScript ile Next.js 16.5.1 (App Router) + React 19.3.1; veritabanı PostgreSQL 18 (yerelde Docker, canlıda Neon); veri erişimi Prisma 7.10.1; arayüz Tailwind CSS 4.3.5, Figma değişkenleri CSS değişkenlerine aktarılarak. Çalışma ortamı Node.js 26.14.0 LTS, paket yöneticisi npm ve tam sabit sürümler. Sürümlerin ayrıntısı [architecture.md](../architecture.md).

## Consequences

- Kolaylaşan: ziyaretçi sayfaları, panel ve sunucu tek projede, tek dil; Vercel ile doğal uyum; Prisma şeması veri modelinin tek kaynağı; Figma renkleri tek yerden yönetilir.
- Zorlaşan: Next.js'in önbellek ve Server Action modeli dikkat ister ([conventions.md](../conventions.md), Known traps); Prisma'nın sunucusuz ortamda bağlantı havuzu ayarı gerekir; Node 26'nın makinelere kurulması gerekir; TypeScript sürümü iskelette ayrıca sabitlenmeli.

## Alternatives considered

- Next.js + ayrı NestJS API — iş bölümü netleşir, ama iki proje ve iki yayına alma demek; ilk sürüm 1–2 hafta uzar.
- Django + PostgreSQL — güçlü hazır yönetim altyapısı, ama Figma'daki özel panel için yine ayrı bir arayüz katmanı gerekir.

## Revisit when

Panel ile site ayrı ölçeklenmek ya da ayrı ekiplerce geliştirilmek zorunda kalırsa; Prisma bir sınır yüzünden (performans, sorgu yeteneği) engel olursa.
