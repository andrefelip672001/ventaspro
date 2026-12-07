import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { CarritoProvider } from "@/lib/carrito";
import { TabBar } from "@/components/TabBar";

export const metadata: Metadata = {
  title: "AKOMO | Tú buscas. Ellos compiten. Tú ganas.",
  description: "El marketplace de Santo Domingo: busca un producto, compara a todos los vendedores y elige el mejor precio.",
};

export const viewport: Viewport = {
  themeColor: "#D61F26",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="pb-16 md:pb-0">
        <AuthProvider>
          <CarritoProvider>
            {children}
            <TabBar />
          </CarritoProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
