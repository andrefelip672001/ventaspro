# AKOMO

Marketplace de Santo Domingo, una marca de Grupo Losant S.A.S.
**Tú buscas. Ellos compiten. Tú ganas.**

## Pantallas

| Ruta | Pantalla |
| --- | --- |
| `/` | Inicio: banners, categorías, productos recientes |
| `/buscar/` | Resultados por texto o categoría, ordenados por precio (`?q=`, `?cat=`) |
| `/categorias/` | Todas las categorías |
| `/producto/?id=…` | Ficha del producto y comparación de vendedores |
| `/admin/` | Panel de AKOMO (solo administradores): entregas, retiros, reembolsos, comisión |
| `/ingresar/` | Crear cuenta e iniciar sesión |
| `/vendedor/` | Panel: tus productos, pausar y eliminar |
| `/vendedor/nuevo/` | Publicar un producto con fotos |

## Primera vez con Supabase

1. En Supabase abre **SQL Editor → New query**, pega todo el contenido de `supabase/schema.sql` y pulsa **Run**.
   Crea las tablas, las reglas de seguridad y el almacenamiento de fotos.
2. En **Authentication → Sign In / Providers → Email**, para probar rápido puedes desactivar
   **Confirm email** (así no hay que abrir un correo cada vez). Actívalo de nuevo al lanzar.
3. En **Authentication → URL Configuration** pon como **Site URL**:
   `https://andrefelip672001.github.io/ventaspro/`
   y agrega también `http://localhost:3000` en Redirect URLs.

## Probar en tu computador

```bash
npm install
npm run dev        # http://localhost:3000
```

Los datos de conexión están en `.env` (URL y clave *publishable*, que son públicas).
**Nunca** pongas ahí la clave *secret*.

## Publicar en GitHub Pages

Cada `git push` a `main` publica solo (`.github/workflows/pages.yml`).
Settings → Pages → Source: **GitHub Actions**.

## Cambiar de hosting después

La dirección base sale de `NEXT_PUBLIC_BASE_PATH` (ver `next.config.mjs`). En Vercel u otro
hosting con dominio propio se deja vacía y no hay que tocar el código.

> GitHub Pages no permite usarse como hosting de un negocio en línea. Sirve para
> desarrollo y demostración; al lanzar se pasa a un hosting comercial.

## Estructura

- `app/` pantallas
- `components/` Header, Footer, tarjetas, panel, sesión
- `lib/` conexión a Supabase, tipos y utilidades
- `supabase/schema.sql` base de datos

## Pagos

Ver `PAGOS.md` (flujo del dinero, comisión, modo de prueba y cómo conectar DeUna).

## Pendiente

- Conexión real con DeUna (esqueleto en `supabase/functions/`)
- Notificaciones (correo/push), calificaciones y pago único para varios vendedores
- Calificaciones de vendedores
- Verificación de vendedores y panel de administración

## Crear al primer administrador
Después de ejecutar `supabase/schema.sql` y de registrarte en el sitio, ejecuta en el SQL Editor:

```sql
insert into public.administradores (id) select id from auth.users where email = 'tu@correo.com';
```
Luego, en **Mi cuenta** aparece "Panel AKOMO". Nadie puede hacerse administrador desde la web.


## Entregas con repartidor y QR (paso 5)

1. Corre `supabase/schema.sql` completo otra vez en el SQL Editor (es seguro repetirlo).
2. El repartidor crea su cuenta normal en AKOMO (ingresar → crear cuenta).
3. En **Panel AKOMO → Repartidores**, el administrador lo agrega con su correo.
4. Cuando un pedido está "Listo para recoger", en **Pedidos** eliges al repartidor y pulsas "Ya lo recogí · en camino". En ese momento se genera el QR del cliente.
5. El cliente ve su QR (y un código de 6 dígitos de respaldo) dentro de su pedido.
6. El repartidor entra a **Cuenta → Mis entregas**, pulsa "Escanear QR del cliente" y la entrega queda confirmada. El QR solo sirve una vez.

Notas: el escáner usa la cámara del celular y necesita HTTPS. El código de 6 dígitos se bloquea tras 5 intentos fallidos (el QR sigue funcionando; el administrador también puede marcar "entregado" a mano).
