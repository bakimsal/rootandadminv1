// Panel yerleşimi (Şerit A, spec 0101).
import { PanelOrnegi } from "@/src/ui/panel/panel-ornegi.client";

export default function Bolum() {
  return (
    <section aria-labelledby="bolum-panel" className="flex flex-col gap-6">
      <h2 id="bolum-panel" className="text-h2">
        Panel yerleşimi
      </h2>
      <p className="text-body text-text-secondary">
        Gerçek panel oturum ister. Buradaki örnek aynı çerçeveyi örnek bir
        yazarla, sayfanın tamamında gösterir.
      </p>
      <PanelOrnegi />
    </section>
  );
}
