// auth modülünün genel girişi (Şerit A, docs/ekip-plani.md K-4; spec 0102).
import { cookies, headers } from "next/headers";
import type { Result } from "../../lib/result";
import { getPrisma } from "../db";
import { signIn, type SignInInput } from "./accounts";
import { clientIp } from "./client-ip";
import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "./sessions";

export { requireSession, type Oturum } from "./require-session";
export { cikisYap } from "./sign-out-action";

// Giriş ekranı (B-39) kullanır; o gelene kadar hiçbir sayfa ya da işlem çağırmaz (koruma.test.ts).
export async function girisYap(input: SignInInput): Promise<Result<null>> {
  const requestHeaders = await headers();
  const result = await signIn(
    getPrisma(),
    input,
    {
      ip: clientIp(requestHeaders),
      userAgent: requestHeaders.get("user-agent") ?? "",
    },
    new Date(),
  );
  if (!result.ok) return result;
  const { token, expiresAt } = result.value;
  (await cookies()).set(SESSION_COOKIE, token, {
    ...SESSION_COOKIE_OPTIONS,
    expires: expiresAt,
  });
  return { ok: true, value: null };
}
