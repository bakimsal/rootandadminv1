// Prisma CLI adresinin seçimi (spec 0005, review M-1): havuzsuz adres yalnız Vercel derlemesinde.
import { describe, expect, it } from "vitest";
import { cliDatabaseUrl } from "../../prisma/database-url";

const LOCAL = "postgresql://yerel@localhost:5432/db";
const UNPOOLED = "postgresql://havuzsuz@uzak/db";

describe("Prisma CLI adresi (prisma/database-url.ts)", () => {
  it("yerelde ve CI'da DATABASE_URL_UNPOOLED tanımlı olsa bile DATABASE_URL kullanılır", () => {
    expect(
      cliDatabaseUrl({ DATABASE_URL: LOCAL, DATABASE_URL_UNPOOLED: UNPOOLED }),
    ).toBe(LOCAL);
  });

  it("Vercel derlemesinde havuzsuz adres kullanılır", () => {
    expect(
      cliDatabaseUrl({
        VERCEL: "1",
        DATABASE_URL: LOCAL,
        DATABASE_URL_UNPOOLED: UNPOOLED,
      }),
    ).toBe(UNPOOLED);
  });

  it("Vercel'de havuzsuz adres yoksa DATABASE_URL kullanılır", () => {
    expect(cliDatabaseUrl({ VERCEL: "1", DATABASE_URL: LOCAL })).toBe(LOCAL);
  });

  it("hiçbiri yoksa boş döner (prisma generate bağlantı istemez)", () => {
    expect(cliDatabaseUrl({})).toBe("");
  });

  it(".env.local'den gelen VERCEL sayılmaz: süreç Vercel'de değilse DATABASE_URL (L-2)", () => {
    expect(
      cliDatabaseUrl(
        { VERCEL: "1", DATABASE_URL: LOCAL, DATABASE_URL_UNPOOLED: UNPOOLED },
        false,
      ),
    ).toBe(LOCAL);
  });
});
