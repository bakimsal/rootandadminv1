// Prisma istemcisinin tek giriş noktası (architecture.md, FD-2/FD-3).
// Diğer modüller veritabanına yalnız buradan erişir; tabloların sahipliği kendi modüllerindedir.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/client";

// Üretilen bütün model ve enum tipleri buradan açılır; yeni tablo ekleyen paket bu ortak dosyaya dokunmaz
// (spec 0007 review R2-L-2).
export * from "./generated/client";

export function createPrismaClient(connectionString: string): PrismaClient {
  // pg'nin varsayılan bağlantı zaman aşımı yok (Prisma 7); askıda kalmasın.
  const adapter = new PrismaPg({
    connectionString,
    connectionTimeoutMillis: 5_000,
  });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Uygulamanın paylaştığı istemci; geliştirmede sıcak yeniden yüklemede çoğalmasın.
export function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL tanımlı değil (.env.local).");
    globalForPrisma.prisma = createPrismaClient(url);
  }
  return globalForPrisma.prisma;
}
