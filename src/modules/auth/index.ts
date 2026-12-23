// auth modülünün genel girişi (Şerit A, docs/ekip-plani.md K-4; spec 0102, spec 0110).
import { cookies, headers } from "next/headers";
import type { Result } from "../../lib/result";
import { getPrisma } from "../db";
import { signIn, verifyCode, type SignInInput } from "./accounts";
import { clientIp } from "./client-ip";
import {
  PENDING_COOKIE,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "./sessions";
import { readTwoFactorKey } from "./two-factor-key";

export { requireSession, type Oturum } from "./require-session";
export { cikisYap } from "./sign-out-action";

async function requestInfo() {
  const requestHeaders = await headers();
  return {
    ip: clientIp(requestHeaders),
    userAgent: requestHeaders.get("user-agent") ?? "",
  };
}

// Girişin iki adımını giriş ekranı (B-39) kullanır; o gelene kadar hiçbir sayfa ya da işlem çağırmaz
// (koruma.test.ts). İlki oturum açmaz, yalnız kod adımının çerezini yazar.
export async function girisYap(input: SignInInput): Promise<Result<null>> {
  const result = await signIn(
    getPrisma(),
    input,
    await requestInfo(),
    new Date(),
  );
  if (!result.ok) return result;
  const { token, expiresAt } = result.value;
  (await cookies()).set(PENDING_COOKIE, token, {
    ...SESSION_COOKIE_OPTIONS,
    expires: expiresAt,
  });
  return { ok: true, value: null };
}

export async function koduDogrula(kod: string): Promise<Result<null>> {
  const jar = await cookies();
  const result = await verifyCode(
    getPrisma(),
    readTwoFactorKey(process.env.TWO_FACTOR_KEY),
    { token: jar.get(PENDING_COOKIE)?.value, code: kod },
    await requestInfo(),
    new Date(),
  );
  if (!result.ok) return result;
  const { token, expiresAt } = result.value;
  jar.set(SESSION_COOKIE, token, {
    ...SESSION_COOKIE_OPTIONS,
    expires: expiresAt,
  });
  // `delete()` Secure yazmaz; tarayıcı `__Host-` çerezini öyle silmez.
  jar.set(PENDING_COOKIE, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0 });
  return { ok: true, value: null };
}
