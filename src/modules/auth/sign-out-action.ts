"use server";

import { cookies } from "next/headers";
import { getPrisma } from "../db";
import { requireSession } from "./require-session";
import {
  deleteSession,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "./sessions";

// Yalnız bu cihazdaki oturumu kapatır (spec 0102, R-6).
export async function cikisYap(): Promise<void> {
  await requireSession();
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(getPrisma(), token);
  // `delete()` Secure yazmaz; tarayıcı `__Host-` çerezini öyle silmez.
  jar.set(SESSION_COOKIE, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0 });
}
