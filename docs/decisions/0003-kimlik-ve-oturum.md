# 0003 · Kimlik ve oturum: kendi oturum sistemimiz + argon2id + TOTP

Status: Accepted
Date: 2026-12-08

## Context

Panelde yalnız iki yazar var, herkese açık kayıt yok. Erişim hassas alan (SA-1). Tasarımda e-posta/şifre girişi, iki adımlı doğrulama (6 haneli kod, yedek kod), şifre sıfırlama ve aktif oturum yönetimi var.

## Decision

Kimlik doğrulamayı küçük, kendi yazdığımız bir `auth` modülü yapar: şifreler argon2id (`argon2` paketi), iki adımlı doğrulama TOTP (`otplib`) ve 10 tek kullanımlık yedek kod; oturumlar veritabanında, çerezde 32 baytlık rastgele jeton ve veritabanında yalnız SHA-256 özeti; şifre sıfırlama 30 dakikalık tek kullanımlık jetonla, e-posta Resend ile. Kurallar: [security.md](../security.md).

## Consequences

- Kolaylaşan: akışın her adımı tasarımla birebir ve tamamen bizim kontrolümüzde; her kural testle ve bilerek bozularak kanıtlanabilir; dış bir kimlik servisine bağımlılık yok.
- Zorlaşan: güvenlik kodu bizim sorumluluğumuzda; her değişiklik hassas alan süreciyle (ek inceleme, bilerek bozma) ilerler; TOTP sırrını şifrelemek için bir uygulama anahtarı yönetilmeli.

## Alternatives considered

- Auth.js — oturumları hazır kütüphane yönetir, ama e-posta/şifre + TOTP akışı onda zorlama kalıyor ve iki adımlı doğrulamayı yine kendimiz yazmamız gerekirdi; kazanç az.
- Barındırılan kimlik servisi — en az kod, ama tasarımdaki ekranlardan sapma, dış bağımlılık ve kullanıcı başına maliyet riski.

## Revisit when

Rol sayısı artarsa, okur hesapları eklenirse ya da sosyal girişe ihtiyaç doğarsa.
