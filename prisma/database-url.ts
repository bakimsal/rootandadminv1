// Prisma CLI'nin (migration, seed) bağlanacağı adres (spec 0005, review M-1).
// Neon'da migration'lar havuzsuz adresle çalışır; bu adres yalnız Vercel derlemesinde (`VERCEL` tanımlı) seçilir.
// Yerelde ve CI'da her zaman DATABASE_URL kullanılır: testler onu geçici veritabanına yöneltir, .env.local'e
// sonradan bir DATABASE_URL_UNPOOLED girse bile komutlar Neon'a gitmez.
// `onVercel` .env.local yüklenmeden önce okunmalı (review L-2): dosyadaki bir VERCEL değeri sayılmaz.
export function cliDatabaseUrl(
  env: Record<string, string | undefined> = process.env,
  onVercel: boolean = Boolean(env.VERCEL),
): string {
  const unpooled = onVercel ? env.DATABASE_URL_UNPOOLED : undefined;
  return unpooled || env.DATABASE_URL || "";
}
