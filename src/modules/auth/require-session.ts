// Panelin koruması (docs/security.md; docs/ekip-plani.md K-4).
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getPrisma } from "../db";
import { findSessionUser, SESSION_COOKIE } from "./sessions";

export type Oturum = { kullaniciId: string; eposta: string; ad: string };

// Yerleşim ve sayfa aynı istekte tek sorgu paylaşır; istekler arası önbellek yoktur.
const currentUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? findSessionUser(getPrisma(), token, new Date()) : null;
});

// Her panel sayfası, yerleşimi, Server Action ve rota işleyicisi ilk satırında çağırır (koruma.test.ts denetler).
// Veritabanına ulaşılamazsa fırlatır; panel yine açılmaz.
export async function requireSession(): Promise<Oturum> {
  const user = await currentUser();
  if (!user) redirect("/yonetim/giris");
  return { kullaniciId: user.id, eposta: user.email, ad: user.name };
}
