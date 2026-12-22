// Ham renk denetiminin kendisini korur (spec 0006, AC-6).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findRawColors } from "../../scripts/check-raw-colors";

const fixtures = join(import.meta.dirname, "fixtures");

describe("ham renk denetimi (scripts/check-raw-colors.ts)", () => {
  it("hex, Tailwind keyfi rengi ve renk fonksiyonlarını dosya ve satırıyla bulur", () => {
    const found = findRawColors(["app", "src"], join(fixtures, "ihlal"));
    expect(found).toEqual(
      expect.arrayContaining([
        { file: "app/kart.css", line: 2, value: "#fff" },
        { file: "app/kart.css", line: 3, value: "#22d3ee1f" },
        { file: "app/dugme.ts", line: 1, value: "#22d3ee" },
        { file: "app/dugme.ts", line: 2, value: "rgba(" },
        { file: "src/renkler.ts", line: 1, value: "hsl(" },
        { file: "src/renkler.ts", line: 1, value: "oklch(" },
        { file: "src/renkler.ts", line: 1, value: "#abcd" },
        // Review L-1: büyük harfli fonksiyon ve keyfi değerde adlandırılmış renk.
        { file: "app/buyuk-harf.ts", line: 1, value: "RGB(" },
        { file: "app/buyuk-harf.ts", line: 2, value: "-[red]" },
        { file: "app/buyuk-harf.ts", line: 2, value: "-[color:White]" },
        // B-36: keyfi özellik ve bileşik keyfi değerin içindeki adlandırılmış renk.
        { file: "app/keyfi-ozellik.ts", line: 1, value: "red" },
        { file: "app/keyfi-ozellik.ts", line: 1, value: "Blue" },
        { file: "app/keyfi-ozellik.ts", line: 3, value: "red" },
        { file: "app/keyfi-ozellik.ts", line: 3, value: "white" },
        { file: "app/keyfi-ozellik.ts", line: 3, value: "black" },
      ]),
    );
    expect(found).toHaveLength(15);
  });

  it("tema dosyası, değişkenler, bağlantı çapaları, HTML varlıkları ve renk olmayan keyfi değerler serbest", () => {
    expect(findRawColors(["app"], join(fixtures, "izinli"))).toEqual([]);
  });

  it("bugünkü kodda ham renk yok", () => {
    expect(findRawColors(["app", "src"])).toEqual([]);
  });
});
