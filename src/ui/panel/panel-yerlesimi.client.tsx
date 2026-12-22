"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  PanelCercevesi,
  type CikisYap,
  type PanelKullanicisi,
} from "./panel-cercevesi.client";

export type PanelYerlesimiProps = {
  kullanici: PanelKullanicisi;
  cikisYap: CikisYap;
  children: ReactNode;
};

export function PanelYerlesimi({ cikisYap, ...props }: PanelYerlesimiProps) {
  async function cikVeAyril() {
    try {
      await cikisYap();
    } catch (hata) {
      // Oturum başka yerden kapanmışsa işlem girişe yönlendirir; bu bir hata değildir.
      const digest = (hata as { digest?: string } | null)?.digest;
      if (!digest?.startsWith("NEXT_REDIRECT")) throw hata;
    }
    // Tam sayfa geçişi: Next.js'in tarayıcıda tuttuğu panel sayfaları da gider (spec 0102, AC-8).
    window.location.replace("/yonetim/giris");
  }

  return (
    <PanelCercevesi
      yol={usePathname() ?? ""}
      cikisYap={cikVeAyril}
      {...props}
    />
  );
}
