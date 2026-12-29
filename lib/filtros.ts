// Filtros rápidos de la tienda ("islas"): se calculan siempre con los datos reales de la base de datos.
export type Filtro = "ofertas" | "nuevos" | "ultimas" | "usados";

export const FILTROS_TIENDA: Record<Filtro, string> = {
  ofertas: "Ofertas",
  nuevos: "Recién llegados (últimos 7 días)",
  ultimas: "Últimas unidades",
  usados: "Segunda mano",
};

export const esFiltro = (v: string | null): v is Filtro => !!v && v in FILTROS_TIENDA;

export const hace7dias = () => new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
