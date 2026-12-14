import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mútua ObrasGov | Hub Nacional de Oportunidades Públicas",
  description:
    "Radar inteligente de contratações públicas, Raio-X de editais por IA, Consórcios Mútua e Auxílios Reembolsáveis para profissionais do Sistema Confea/Crea/Mútua.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
