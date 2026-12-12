import type { Metadata } from "next";
import { ProveedorDatos } from "./datos-contexto";
import { Shell } from "./shell";

export const metadata: Metadata = { title: "FacturaHN – Panel" };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProveedorDatos>
      <Shell>{children}</Shell>
    </ProveedorDatos>
  );
}
