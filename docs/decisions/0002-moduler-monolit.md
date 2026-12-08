# 0002 · Modüler monolit ve zamanlayıcısız zamanlanmış yayın

Status: Accepted
Date: 2026-12-08

## Context

İki yazar, küçük yük, tek veritabanı. Taslak gizliliği (SA-2) ve erişim (SA-1) hassas; sınırların kodla değil araçla korunması isteniyor. Zamanlanmış içerik yayın zamanından en geç 5 dakika sonra görünmeli (BR-2).

## Decision

Tek bir Next.js uygulaması; iş mantığı altı modülde (`auth`, `content`, `taxonomy`, `media`, `authors`, `settings`), her biri yalnız `index.ts` üzerinden açılır. Yasak bağımlılıklar FD-1…FD-4 dependency-cruiser ile doğrulama komutunda denetlenir. Zamanlanmış yayın için ayrı bir zamanlayıcı yok: ziyaretçi sorgusu "Yayında ya da yayın tarihi gelmiş Zamanlanmış" içeriği döndürür, ziyaretçi sayfa önbelleği en fazla 5 dakikada bir yenilenir. Ayrıntı: [architecture.md](../architecture.md).

## Consequences

- Kolaylaşan: tek yayına alma, tek veritabanı işlemi (transaction), çalışması gereken bir arka plan işi yok; taslak sızıntısı tek bir giriş noktasında (`content/public`) korunur.
- Zorlaşan: panel ve site aynı saldırı yüzeyini paylaşır (bu yüzden yetki her uç noktada kontrol edilir); "durum" alanı Zamanlanmış kalsa da içerik görünür olur, panel ve gösterge sayıları bu türetilmiş durumu dikkate almalı.

## Alternatives considered

- Aynı depoda iki uygulama (site + panel, ayrı alt alan adı) — saldırı yüzeyi daha iyi ayrılır, ama iki yayına alma ve ortak paket yönetimi gerekir; yaklaşık bir hafta ekler.
- Dakikalık zamanlayıcı (cron) ile durumu Yayında'ya çevirmek — durum alanı her zaman doğru olur, ama çalışması ve izlenmesi gereken bir iş eklenir; Vercel Hobby'deki zamanlayıcı sınırlarına bağlanır.

## Revisit when

Panel için ayrı bir güvenlik sınırı gerekirse; zamanlanmış yayın dışında arka plan işi (toplu e-posta, bildirim) ihtiyacı doğarsa.
