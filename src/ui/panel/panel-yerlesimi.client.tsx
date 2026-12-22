"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  PanelCercevesi,
  type PanelKullanicisi,
} from "./panel-cercevesi.client";

export type PanelYerlesimiProps = {
  kullanici: PanelKullanicisi;
  children: ReactNode;
};

export function PanelYerlesimi(props: PanelYerlesimiProps) {
  return <PanelCercevesi yol={usePathname() ?? ""} {...props} />;
}
