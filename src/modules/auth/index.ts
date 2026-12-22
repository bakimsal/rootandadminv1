// auth modülünün genel girişi (Şerit A, docs/ekip-plani.md K-4).
// T-0 taslağı: giriş sistemi (B-38) gelene kadar oturum yoktur, panel herkese kapalıdır (SA-1).
import { redirect } from "next/navigation";

export type Oturum = { kullaniciId: string; eposta: string; ad: string };

// Her panel sayfası, Server Action ve rota işleyicisi ilk satırında çağırır (docs/security.md).
export async function requireSession(): Promise<Oturum> {
  redirect("/yonetim/giris");
}
