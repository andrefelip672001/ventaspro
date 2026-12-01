export type Categoria = { id: string; nombre: string; icono: string; hijas?: { id: string; nombre: string }[] };

export const LEMA = "Tú buscas. Ellos compiten. Tú ganas.";
export const CIUDAD = "Santo Domingo";

// Categorías principales. Los "id" coinciden con el "slug" de la tabla categorias en Supabase.
export const categorias: Categoria[] = [
  { id: "tecnologia", nombre: "Tecnología", icono: "smartphone" },
  { id: "hogar", nombre: "Hogar", icono: "home" },
  { id: "moda", nombre: "Moda", icono: "shirt" },
  {
    id: "vehiculos",
    nombre: "Vehículos y repuestos",
    icono: "car",
    hijas: [
      { id: "frenos", nombre: "Frenos" },
      { id: "motor", nombre: "Motor" },
      { id: "suspension", nombre: "Suspensión" },
      { id: "electrico", nombre: "Eléctrico" },
      { id: "filtros", nombre: "Filtros" },
      { id: "carroceria", nombre: "Carrocería" },
      { id: "accesorios", nombre: "Accesorios" },
    ],
  },
  { id: "belleza", nombre: "Belleza y salud", icono: "sparkles" },
  { id: "deportes", nombre: "Deportes", icono: "dumbbell" },
  { id: "ninos", nombre: "Niños y bebés", icono: "baby" },
  { id: "alimentos", nombre: "Alimentos", icono: "basket" },
  { id: "otros", nombre: "Otros productos", icono: "plus" },
];

export function nombreCategoria(slug: string) {
  for (const c of categorias) {
    if (c.id === slug) return c.nombre;
    const h = c.hijas?.find((x) => x.id === slug);
    if (h) return h.nombre;
  }
  return undefined;
}

export const contacto = {
  ubicacion: "Santo Domingo, Ecuador",
  empresa: "Grupo Losant S.A.S.",
};
