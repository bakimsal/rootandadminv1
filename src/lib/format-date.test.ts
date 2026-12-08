import { describe, expect, it } from "vitest";
import { formatDateTr } from "./format-date";

describe("tarih biçimi (spec 0003)", () => {
  it("İstanbul saatiyle 07 Ara 2026", () => {
    // UTC'de 6 Aralık 22:30, İstanbul'da (UTC+3) 7 Aralık 01:30.
    expect(formatDateTr(new Date("2026-12-06T22:30:00Z"))).toBe("07 Ara 2026");
  });

  it("gün tek haneliyse başına sıfır konur", () => {
    expect(formatDateTr(new Date("2026-05-01T09:00:00Z"))).toBe("01 May 2026");
  });
});
