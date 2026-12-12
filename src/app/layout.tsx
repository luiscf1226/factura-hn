import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FacturaHN – Facturación para negocios en Honduras",
  description:
    "Prototipo de facturación pensado para el régimen del SAR: CAI, rangos autorizados, ISV 15 % y 18 %, exoneraciones, notas de crédito y PDF listo para imprimir.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-HN">
      <body className={inter.variable}>{children}</body>
    </html>
  );
}
