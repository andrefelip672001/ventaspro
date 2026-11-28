export type Categoria = { id: string; nombre: string; icono: string };

// Las categorías de la portada. Los "id" coinciden con el "slug" de la tabla categorias en Supabase.
export const categorias: Categoria[] = [
  { id: "frenos", nombre: "Frenos", icono: "disc" },
  { id: "motor", nombre: "Motor", icono: "cog" },
  { id: "suspension", nombre: "Suspensión", icono: "waves" },
  { id: "electrico", nombre: "Eléctrico", icono: "zap" },
  { id: "filtros", nombre: "Filtros", icono: "filter" },
  { id: "carroceria", nombre: "Carrocería", icono: "car" },
  { id: "accesorios", nombre: "Accesorios", icono: "package" },
  { id: "", nombre: "Y más...", icono: "plus" },
];

export const contacto = {
  whatsapp: "+593 99 123 4567",
  correo: "info@ventaspro.com",
};
