export type Producto = {
  id: string;
  vendedor_id: string;
  titulo: string;
  descripcion: string | null;
  precio: number;
  stock: number;
  estado: string;
  marca: string | null;
  modelo: string | null;
  anio_desde: number | null;
  anio_hasta: number | null;
  numero_parte: string | null;
  fotos: string[];
  activo: boolean;
  created_at: string;
  categorias?: { nombre: string; slug: string } | null;
  profiles?: {
    nombre: string | null;
    nombre_tienda: string | null;
    whatsapp: string | null;
    ciudad: string | null;
  } | null;
};

export type CategoriaDB = { id: number; slug: string; nombre: string };

export const SELECT_PRODUCTO = "*, categorias(nombre,slug), profiles(nombre,nombre_tienda,whatsapp,ciudad)";

export function enlaceWhatsApp(numero: string, texto: string) {
  let d = numero.replace(/\D/g, "");
  if (d.startsWith("0")) d = "593" + d.slice(1); // número local de Ecuador
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}

export function textoCompatibilidad(p: Producto) {
  const partes = [p.marca, p.modelo].filter(Boolean).join(" ");
  const anios =
    p.anio_desde && p.anio_hasta
      ? p.anio_desde === p.anio_hasta
        ? `${p.anio_desde}`
        : `${p.anio_desde}-${p.anio_hasta}`
      : p.anio_desde
        ? `desde ${p.anio_desde}`
        : "";
  return [partes, anios].filter(Boolean).join(" · ");
}
