import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./theme.css";
export const metadata: Metadata = {
  title: "Figueira Omegaverso",
  description: "Mercado, casa e programação da nossa viagem para Figueira.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4f8f8",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
