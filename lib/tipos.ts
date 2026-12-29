export type Producto = {
  id: string;
  vendedor_id: string;
  categoria_id?: number | null;
  titulo: string;
  descripcion: string | null;
  precio: number;
  precio_anterior?: number | null;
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
    ciudad: string | null;
  } | null;
};

export type CategoriaDB = { id: number; slug: string; nombre: string; padre_id: number | null };

// El teléfono del vendedor es privado: no se pide aquí.
export const SELECT_PRODUCTO = "*, categorias(nombre,slug), profiles(nombre,nombre_tienda,ciudad)";

export function nombreTienda(p: Producto) {
  return p.profiles?.nombre_tienda || p.profiles?.nombre || "Vendedor";
}

// Clave para reconocer que dos publicaciones son el mismo producto (mismo título y marca, sin tildes ni mayúsculas).
export function claveProducto(p: Pick<Producto, "titulo" | "marca">) {
  return `${p.titulo} ${p.marca ?? ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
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

// Porcentaje de descuento si el vendedor indicó un precio anterior mayor al actual.
export function descuento(p: Pick<Producto, "precio" | "precio_anterior">) {
  const antes = Number(p.precio_anterior ?? 0);
  const ahora = Number(p.precio);
  if (!antes || antes <= ahora) return 0;
  return Math.round((1 - ahora / antes) * 100);
}
