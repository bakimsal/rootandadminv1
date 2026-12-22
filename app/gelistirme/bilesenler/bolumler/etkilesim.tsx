// Etkileşim bileşenleri (Şerit A, spec 0100). Üzerine gelme, basılı ve odak hâlleri canlıdır: fare ve klavyeyle denenir.
import type { ReactNode } from "react";
import {
  Dugme,
  DugmeBaglantisi,
  Etiket,
  Filtre,
  FormAlani,
  IkonDugmesi,
  Logo,
  Simge,
  SIMGE_ADLARI,
} from "@/src/ui/etkilesim";

const TURLER = [
  ["birincil", "Birincil"],
  ["ikincil", "İkincil"],
  ["yalin", "Yalın"],
  ["tehlike", "Tehlike"],
] as const;
const BOYUTLAR = [
  ["kucuk", "küçük"],
  ["orta", "orta"],
  ["buyuk", "büyük"],
] as const;
const YARDIM = "Kısa bir yardım metni.";
const KAPALI = "Bu alan şu anda kullanılamıyor.";

function Grup({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6 rounded-card border border-border-default bg-bg-surface p-8">
      <h3 className="text-h4">{baslik}</h3>
      {children}
    </div>
  );
}

// Her tür için varsayılan, hatalı ve devre dışı alan.
function alanHalleri(ad: string) {
  return [
    { etiket: ad, yardim: YARDIM },
    { etiket: `${ad} (hatalı)`, yardim: YARDIM, hata: "Bu alanı düzeltin." },
    { etiket: `${ad} (devre dışı)`, yardim: KAPALI, disabled: true },
  ];
}

const Secenekler = () => (
  <>
    <option value="">Bir ilgi alanı seçin</option>
    <option value="siber-guvenlik">Siber Güvenlik</option>
    <option value="yapay-zeka">Yapay Zekâ</option>
  </>
);

export default function Bolum() {
  return (
    <section aria-labelledby="bolum-etkilesim" className="flex flex-col gap-6">
      <h2 id="bolum-etkilesim" className="text-h2">
        Etkileşim bileşenleri
      </h2>

      <Grup baslik="Düğme">
        {TURLER.map(([tur, ad]) => (
          <div key={tur} className="flex flex-wrap items-center gap-4">
            {BOYUTLAR.map(([boyut, boyutAdi]) => (
              <Dugme key={boyut} tur={tur} boyut={boyut}>
                {ad} {boyutAdi}
              </Dugme>
            ))}
            <Dugme
              tur={tur}
              solSimge={tur === "tehlike" ? "trash" : "plus"}
              sagSimge="arrow-right"
            >
              {ad} simgeli
            </Dugme>
            <Dugme tur={tur} disabled>
              {ad} devre dışı
            </Dugme>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-4">
          <DugmeBaglantisi href="#bolum-etkilesim" sagSimge="arrow-right">
            Bağlantı
          </DugmeBaglantisi>
          <IkonDugmesi simge="menu" etiket="Menüyü aç" />
          <IkonDugmesi simge="pencil" etiket="Düzenle" boyut="kucuk" />
          <IkonDugmesi simge="trash" etiket="Sil (devre dışı)" disabled />
        </div>
      </Grup>

      <Grup baslik="Form alanı">
        <div className="grid gap-6 md:grid-cols-3">
          {alanHalleri("Metin").map((hal) => (
            <FormAlani
              key={hal.etiket}
              tur="metin"
              defaultValue="ornek@rootandadmin.com"
              {...hal}
            />
          ))}
          {alanHalleri("Çok satırlı").map((hal) => (
            <FormAlani
              key={hal.etiket}
              tur="cok-satirli"
              placeholder="Bir konu öneriniz mi var?"
              {...hal}
            />
          ))}
          {alanHalleri("Arama").map((hal) => (
            <FormAlani
              key={hal.etiket}
              tur="arama"
              placeholder="Güvenlik, yapay zekâ…"
              {...hal}
            />
          ))}
          {alanHalleri("Seçim").map((hal) => (
            <FormAlani key={hal.etiket} tur="secim" {...hal}>
              <Secenekler />
            </FormAlani>
          ))}
          {alanHalleri("Onay").map((hal) => (
            <FormAlani
              key={hal.etiket}
              tur="onay"
              metin="Yeni yazılardan haberdar olmak istiyorum."
              defaultChecked={hal.disabled}
              {...hal}
            />
          ))}
          <FormAlani tur="metin" etiket="Gizli etiket" etiketGizli />
          <FormAlani tur="onay" etiket="Beni hatırla" defaultChecked />
        </div>
      </Grup>

      <Grup baslik="En dar hâller">
        <p className="text-small text-text-secondary">
          Dokunmatik ekranda her biri en az 44 × 44 px dokunma alanı kaplar.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          {BOYUTLAR.map(([boyut]) => (
            <Dugme key={boyut} tur="ikincil" boyut={boyut}>
              1
            </Dugme>
          ))}
          <DugmeBaglantisi href="#bolum-etkilesim" tur="ikincil" boyut="kucuk">
            2
          </DugmeBaglantisi>
          <Filtre secili={false}>3</Filtre>
          <div className="w-fit">
            <FormAlani tur="onay" etiket="Satırı seç" etiketGizli />
          </div>
        </div>
      </Grup>

      <Grup baslik="Etiket ve filtre">
        <div className="flex flex-wrap items-center gap-3">
          <Etiket>Siber Güvenlik</Etiket>
          <Filtre secili>Tüm yazılar</Filtre>
          <Filtre secili={false}>Yapay Zekâ</Filtre>
        </div>
      </Grup>

      <Grup baslik="Simge">
        <ul className="grid grid-cols-3 gap-4 md:grid-cols-6">
          {SIMGE_ADLARI.map((ad) => (
            <li
              key={ad}
              data-simge={ad}
              className="flex flex-col items-center gap-2 text-small text-text-secondary"
            >
              <Simge ad={ad} />
              {ad}
            </li>
          ))}
        </ul>
      </Grup>

      <Grup baslik="Logo">
        <div className="flex flex-wrap items-center gap-8">
          <Logo />
          <Logo yukseklik={36} />
          <Logo bicim="simge" />
        </div>
      </Grup>
    </section>
  );
}
