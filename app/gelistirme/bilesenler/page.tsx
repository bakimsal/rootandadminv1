// Bileşen sayfası (spec 0006, R-4, R-5): yalnız geliştirmede ve testlerde açılır; canlıda 404.
// Ortak dosya: her bölüm kendi `bolumler/` dosyasında dolar, bu dosya değişmez (docs/ekip-plani.md K-3).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Editor from "./bolumler/editor";
import Etkilesim from "./bolumler/etkilesim";
import Panel from "./bolumler/panel";
import Site from "./bolumler/site";
import Temeller from "./bolumler/temeller";
import Yonetim from "./bolumler/yonetim";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bileşenler — rootandadmin",
  robots: { index: false, follow: false },
};

function isOpen() {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.BILESEN_SAYFASI === "1"
  );
}

export default function BilesenlerPage() {
  if (!isOpen()) notFound();

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-16 px-8 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">Bileşenler</h1>
        <p className="text-body text-text-secondary">
          Figma &quot;Design System&quot; sayfasından gelen temeller. Yalnız
          geliştirmede açılır.
        </p>
      </header>

      <Temeller />
      <Etkilesim />
      <Yonetim />
      <Panel />
      <Site />
      <Editor />
    </main>
  );
}
