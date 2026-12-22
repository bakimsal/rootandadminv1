// "Abdulbaki İmsal" → "Aİ": ilk ve son sözcüğün ilk harfi, Türkçe büyük harfle (spec 0101, D-5).
export function basHarfler(ad: string): string {
  const sozcukler = ad.trim().split(/\s+/);
  const uclar =
    sozcukler.length > 1 ? [sozcukler[0], sozcukler.at(-1)!] : sozcukler;
  return uclar
    .map((sozcuk) => [...sozcuk][0] ?? "")
    .join("")
    .toLocaleUpperCase("tr-TR");
}
