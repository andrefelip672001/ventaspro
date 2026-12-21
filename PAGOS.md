# Pagos en AKOMO

## Cómo fluye el dinero
1. El cliente hace el pedido → el stock se reserva (30 min para pagar; si no, se cancela solo).
2. Paga con DeUna → el dinero entra a la cuenta de AKOMO.
3. DeUna avisa al `webhook-deuna` → el pedido pasa a **pagado**, se calcula la comisión y el neto del vendedor.
4. El vendedor prepara → AKOMO recoge y entrega (estados "en camino" / "entregado").
5. El cliente confirma "Lo recibí" → el neto pasa a **saldo disponible** del vendedor.
6. El vendedor pide un retiro (mínimo $5) → AKOMO le transfiere y lo marca como pagado.

El saldo del vendedor **no se edita a mano**: siempre se calcula desde los pedidos y retiros.

## Comisión
Está en la tabla `configuracion` (por defecto 10 %, es un valor provisional). Para cambiarla:
`update public.configuracion set comision_pct = 8 where id = 1;`
Solo afecta a los pedidos que se paguen después del cambio.

## Modo de prueba vs. DeUna real
- `configuracion.modo_pago = 'simulado'`: el pedido muestra el botón **Pagar (prueba)**. Sirve para probar todo el flujo sin cobrar.
- Cuando DeUna esté conectado: `update public.configuracion set modo_pago = 'deuna' where id = 1;` (apaga el botón de prueba).

## Conectar DeUna (cuando entreguen la documentación)
1. Completar los puntos "AJUSTAR (DeUna)" en `supabase/functions/crear-pago/index.ts` y `webhook-deuna/index.ts`.
2. Guardar los secretos en Supabase: `DEUNA_API_URL`, `DEUNA_API_KEY`, `DEUNA_WEBHOOK_SECRET`, `SITE_URL`, `WEBHOOK_URL`.
3. Desplegar: `supabase functions deploy crear-pago` y `supabase functions deploy webhook-deuna --no-verify-jwt`.
4. Pasar `modo_pago` a `'deuna'` y hacer una compra real de $1 para verificar.

## Antes de cobrar de verdad
- Hosting comercial (GitHub Pages no permite tiendas) y correo de confirmación activado.
- RUC y cuenta de Grupo Losant S.A.S. en DeUna.
- Asesoría contable/legal sobre retener dinero de terceros, facturación y retenciones de impuestos.
- Política de devoluciones y reembolsos (hoy un pedido pagado no se puede cancelar desde la web).
