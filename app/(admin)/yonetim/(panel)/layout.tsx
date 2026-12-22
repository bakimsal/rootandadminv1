// Panel yerleşimi (Şerit A). Görünümü src/ui/panel (spec 0101).
import { cikisYap, requireSession } from "@/src/modules/auth";
import { PanelYerlesimi } from "@/src/ui/panel";

export const dynamic = "force-dynamic";

// Yerleşim de oturumu kendisi denetler: Next.js yerleşimi sayfanın yönlendirmesinden bağımsız çizer ve
// denetlemeseydi içeriği oturumsuz isteğe giderdi (SA-1, spec 0007 review M-1). Giriş ekranları bu
// yüzden `(panel)` dışında, `(giris)` grubundadır.
export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { ad } = await requireSession();

  // Tarayıcıya yalnız ad gider; e-posta ve kimlik gitmez.
  return (
    <PanelYerlesimi kullanici={{ ad }} cikisYap={cikisYap}>
      {children}
    </PanelYerlesimi>
  );
}
