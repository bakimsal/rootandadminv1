import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "rootandadmin",
  description:
    "Siber güvenlik, yapay zeka ve yazılım üzerine derinlemesine yazılar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
