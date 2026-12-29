export type EstadoPedido =
  | "pendiente" | "pagado" | "preparando" | "listo" | "en_camino" | "entregado" | "completado" | "cancelado";

export type ItemPedido = { id: number; titulo: string; precio: number; cantidad: number; foto: string | null; producto_id: string | null };

export type Pedido = {
  id: string;
  numero: number;
  comprador_id: string;
  vendedor_id: string;
  estado: EstadoPedido;
  total: number;
  comision: number | null;
  neto_vendedor: number | null;
  repartidor: string | null;
  repartidor_id?: string | null;
  created_at: string;
  pedido_items?: ItemPedido[];
  vendedor?: { nombre: string | null; nombre_tienda: string | null } | null;
  comprador?: { nombre: string | null } | null;
};

export const SELECT_PEDIDO =
  "*, pedido_items(*), vendedor:profiles!vendedor_id(nombre,nombre_tienda), comprador:profiles!comprador_id(nombre)";

export const ESTADOS: Record<EstadoPedido, { texto: string; color: string }> = {
  pendiente: { texto: "Pendiente de pago", color: "bg-amber-100 text-amber-800" },
  pagado: { texto: "Pagado", color: "bg-blue-100 text-blue-800" },
  preparando: { texto: "Preparando", color: "bg-blue-100 text-blue-800" },
  listo: { texto: "Listo para recoger", color: "bg-indigo-100 text-indigo-800" },
  en_camino: { texto: "En camino", color: "bg-indigo-100 text-indigo-800" },
  entregado: { texto: "Entregado", color: "bg-green-100 text-green-800" },
  completado: { texto: "Completado", color: "bg-green-100 text-green-800" },
  cancelado: { texto: "Cancelado", color: "bg-gray-200 text-gray-700" },
};

export const PASOS: EstadoPedido[] = ["pendiente", "pagado", "preparando", "listo", "en_camino", "entregado", "completado"];

export const dinero = (n: number | string) => `$ ${Number(n).toFixed(2)}`;

export function fecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-EC", { day: "numeric", month: "short", year: "numeric" });
}

// Traduce los errores que lanza la base de datos a mensajes para la persona.
export function mensajeError(e: unknown) {
  const m = (e instanceof Error ? e.message : (e as { message?: string })?.message) ?? "";
  const mapa: [string, string][] = [
    ["CONTACTO_EXTERNO", "Por tu seguridad, en el chat no se pueden compartir teléfonos, enlaces ni correos. Toda la conversación se queda en AKOMO."],
    ["SIN_SESION", "Inicia sesión para continuar."],
    ["FALTAN_DATOS", "Completa tu dirección y tu teléfono."],
    ["CARRITO_VACIO", "Tu carrito está vacío."],
    ["PRODUCTO_NO_DISPONIBLE", "Uno de los productos ya no está disponible. Quítalo del carrito e intenta de nuevo."],
    ["PRODUCTO_PROPIO", "No puedes comprar tus propios productos."],
    ["SIN_STOCK", "No hay stock suficiente de uno de los productos. Baja la cantidad e intenta de nuevo."],
    ["TRANSICION_NO_PERMITIDA", "Ese cambio de estado no está permitido ahora."],
    ["NO_ENCONTRADO", "No encontramos el pedido."],
    ["MONTO_INCORRECTO", "El monto del pago no coincide con el pedido."],
    ["PAGO_SIMULADO_APAGADO", "El pago de prueba ya no está disponible."],
    ["FALTAN_DATOS_COBRO", "Completa tus datos de cobro (banco, cuenta, titular y documento) antes de retirar."],
    ["RETIRO_MINIMO", "El retiro mínimo es de $ 5.00."],
    ["SALDO_INSUFICIENTE", "No tienes saldo disponible suficiente para ese monto."],
    ["SIN_PERMISO", "No tienes permiso para hacer esto."],
    ["RETIRO_NO_PENDIENTE", "Ese retiro ya fue resuelto."],
    ["COMISION_INVALIDA", "La comisión debe estar entre 0 y 100."],
    ["PEDIDO_NO_PENDIENTE", "Este pedido ya no está pendiente de pago."],
    ["REPARTIDOR_REQUERIDO", "Elige un repartidor activo para poner el pedido en camino."],
    ["USUARIO_NO_ENCONTRADO", "No hay ninguna cuenta con ese correo. La persona debe registrarse primero en AKOMO."],
    ["NO_REPARTIDOR", "Tu cuenta no es de repartidor."],
  ];
  for (const [k, v] of mapa) if (m.includes(k)) return v;
  return m ? `Algo salió mal: ${m}` : "Algo salió mal. Intenta de nuevo.";
}

// Resultado de confirmar_entrega: {ok:false, error:'...'} -> mensaje para el repartidor.
export function errorEntrega(codigo: string) {
  const mapa: Record<string, string> = {
    CODIGO_INVALIDO: "El código no es correcto. Pídele al cliente que abra su pedido y revisa el QR o el código.",
    NO_ASIGNADO: "Este pedido no está asignado a ti. Avisa a AKOMO.",
    YA_ENTREGADO: "Este pedido ya fue entregado (el QR solo se usa una vez).",
    DEMASIADOS_INTENTOS: "Demasiados intentos con el código. Escanea el QR del cliente o avisa a AKOMO.",
  };
  return mapa[codigo] ?? "No se pudo confirmar la entrega. Intenta de nuevo.";
}
