-- AKOMO: base de datos (Grupo Losant S.A.S.) (versión que se puede ejecutar varias veces sin error)
-- Pégalo completo en Supabase -> SQL Editor -> New query -> Run.

-- ============ PERFILES (uno por usuario registrado) ============
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text,
  nombre_tienda text,
  ciudad text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "perfiles visibles para todos" on public.profiles;
drop policy if exists "crear mi perfil" on public.profiles;
drop policy if exists "editar mi perfil" on public.profiles;

-- Los datos de la tienda son públicos (se muestran en la ficha del producto).
create policy "perfiles visibles para todos" on public.profiles
  for select using (true);
create policy "crear mi perfil" on public.profiles
  for insert with check (auth.uid() = id);
create policy "editar mi perfil" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ============ DATOS PRIVADOS DEL VENDEDOR ============
-- El teléfono NUNCA es público: solo lo ve su dueño (y, más adelante, el administrador de AKOMO).
create table if not exists public.perfiles_privados (
  id uuid primary key references public.profiles (id) on delete cascade,
  telefono text,
  updated_at timestamptz not null default now()
);

alter table public.perfiles_privados enable row level security;

drop policy if exists "ver mis datos privados" on public.perfiles_privados;
drop policy if exists "crear mis datos privados" on public.perfiles_privados;
drop policy if exists "editar mis datos privados" on public.perfiles_privados;

create policy "ver mis datos privados" on public.perfiles_privados
  for select using (auth.uid() = id);
create policy "crear mis datos privados" on public.perfiles_privados
  for insert with check (auth.uid() = id);
create policy "editar mis datos privados" on public.perfiles_privados
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Migración: si la versión anterior guardaba el WhatsApp en profiles (público), se mueve a privado y se borra de ahí.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'whatsapp'
  ) then
    insert into public.perfiles_privados (id, telefono)
    select id, whatsapp from public.profiles where whatsapp is not null
    on conflict (id) do nothing;
    alter table public.profiles drop column whatsapp;
  end if;
end $$;

-- Al registrarse un usuario, se crea su perfil automáticamente.
create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nombre)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists al_registrarse on auth.users;
create trigger al_registrarse
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- Perfiles para las cuentas que ya existían antes de este script.
insert into public.profiles (id, nombre)
select id, coalesce(raw_user_meta_data ->> 'nombre', split_part(email, '@', 1))
from auth.users
on conflict (id) do nothing;

-- ============ CATEGORÍAS ============
create table if not exists public.categorias (
  id serial primary key,
  slug text not null unique,
  nombre text not null,
  icono text not null default 'package',
  orden int not null default 0
);

alter table public.categorias enable row level security;

drop policy if exists "categorias visibles para todos" on public.categorias;
create policy "categorias visibles para todos" on public.categorias
  for select using (true);

-- Categorías con jerarquía: una categoría puede tener un padre (ej. Frenos dentro de Vehículos y repuestos).
alter table public.categorias add column if not exists padre_id int references public.categorias (id);

insert into public.categorias (slug, nombre, icono, orden) values
  ('tecnologia', 'Tecnología',            'smartphone', 1),
  ('hogar',      'Hogar',                 'home',       2),
  ('moda',       'Moda',                  'shirt',      3),
  ('vehiculos',  'Vehículos y repuestos', 'car',        4),
  ('belleza',    'Belleza y salud',       'sparkles',   5),
  ('deportes',   'Deportes',              'dumbbell',   6),
  ('ninos',      'Niños y bebés',         'baby',       7),
  ('alimentos',  'Alimentos',             'basket',     8)
on conflict (slug) do nothing;

insert into public.categorias (slug, nombre, icono, orden) values
  ('frenos',     'Frenos',     'disc',    1),
  ('motor',      'Motor',      'cog',     2),
  ('suspension', 'Suspensión', 'waves',   3),
  ('electrico',  'Eléctrico',  'zap',     4),
  ('filtros',    'Filtros',    'filter',  5),
  ('carroceria', 'Carrocería', 'car',     6),
  ('accesorios', 'Accesorios', 'package', 7),
  ('otros',      'Otros productos', 'plus', 99)
on conflict (slug) do nothing;

-- Los repuestos pasan a ser hijos de "Vehículos y repuestos".
update public.categorias
set padre_id = (select id from public.categorias where slug = 'vehiculos')
where slug in ('frenos', 'motor', 'suspension', 'electrico', 'filtros', 'carroceria', 'accesorios');

update public.categorias set orden = 99 where slug = 'otros';

-- ============ PRODUCTOS ============
create table if not exists public.productos (
  id uuid primary key default gen_random_uuid(),
  vendedor_id uuid not null references public.profiles (id) on delete cascade,
  categoria_id int references public.categorias (id),
  titulo text not null check (char_length(titulo) between 3 and 120),
  descripcion text,
  precio numeric(10, 2) not null check (precio >= 0),
  stock int not null default 1 check (stock >= 0),
  estado text not null default 'nuevo' check (estado in ('nuevo', 'usado', 'reconstruido')),
  -- Campos para repuestos (opcionales: otros productos los dejan vacíos)
  marca text,
  modelo text,
  anio_desde int,
  anio_hasta int,
  numero_parte text,
  fotos text[] not null default '{}',
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

-- Precio anterior (opcional): sirve para mostrar el descuento tachado en la tienda.
alter table public.productos add column if not exists precio_anterior numeric(10, 2);
alter table public.productos drop constraint if exists productos_precio_anterior_check;
alter table public.productos add constraint productos_precio_anterior_check check (precio_anterior is null or precio_anterior > precio);

create index if not exists productos_activo_fecha on public.productos (activo, created_at desc);
create index if not exists productos_categoria on public.productos (categoria_id);
create index if not exists productos_vendedor on public.productos (vendedor_id);

alter table public.productos enable row level security;

drop policy if exists "ver productos activos o propios" on public.productos;
drop policy if exists "publicar mis productos" on public.productos;
drop policy if exists "editar mis productos" on public.productos;
drop policy if exists "borrar mis productos" on public.productos;

-- Todos ven los productos activos; cada vendedor ve además los suyos pausados.
create policy "ver productos activos o propios" on public.productos
  for select using (activo or auth.uid() = vendedor_id);
create policy "publicar mis productos" on public.productos
  for insert with check (auth.uid() = vendedor_id);
create policy "editar mis productos" on public.productos
  for update using (auth.uid() = vendedor_id) with check (auth.uid() = vendedor_id);
create policy "borrar mis productos" on public.productos
  for delete using (auth.uid() = vendedor_id);

-- ============ FOTOS (Storage) ============
insert into storage.buckets (id, name, public)
values ('productos', 'productos', true)
on conflict (id) do nothing;

drop policy if exists "fotos visibles para todos" on storage.objects;
drop policy if exists "subir fotos en mi carpeta" on storage.objects;
drop policy if exists "borrar fotos de mi carpeta" on storage.objects;

create policy "fotos visibles para todos" on storage.objects
  for select using (bucket_id = 'productos');

-- Cada usuario solo puede subir/borrar dentro de su propia carpeta (su id).
create policy "subir fotos en mi carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'productos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "borrar fotos de mi carpeta" on storage.objects
  for delete to authenticated
  using (bucket_id = 'productos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============ PEDIDOS (paso 2) ============
-- Un pedido pertenece a UN vendedor. Si el carrito tiene productos de varias tiendas, se crea un pedido por tienda.
create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity,
  comprador_id uuid not null references public.profiles (id),
  vendedor_id uuid not null references public.profiles (id),
  estado text not null default 'pendiente'
    check (estado in ('pendiente','pagado','preparando','listo','en_camino','entregado','completado','cancelado')),
  total numeric(10, 2) not null check (total >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pedidos_comprador on public.pedidos (comprador_id, created_at desc);
create index if not exists pedidos_vendedor on public.pedidos (vendedor_id, created_at desc);

create table if not exists public.pedido_items (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  producto_id uuid references public.productos (id) on delete set null,
  titulo text not null,
  precio numeric(10, 2) not null,
  cantidad int not null check (cantidad > 0),
  foto text
);
create index if not exists pedido_items_pedido on public.pedido_items (pedido_id);

-- Dirección y teléfono del comprador: PRIVADOS. Solo los ve el comprador (y luego el administrador de AKOMO).
create table if not exists public.pedido_entrega (
  pedido_id uuid primary key references public.pedidos (id) on delete cascade,
  direccion text not null,
  referencia text,
  telefono text not null
);

-- Chat interno de cada pedido (comprador <-> vendedor).
create table if not exists public.mensajes (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  autor_id uuid not null references public.profiles (id),
  texto text not null check (char_length(texto) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists mensajes_pedido on public.mensajes (pedido_id, id);

alter table public.pedidos enable row level security;
alter table public.pedido_items enable row level security;
alter table public.pedido_entrega enable row level security;
alter table public.mensajes enable row level security;

drop policy if exists "ver mis pedidos" on public.pedidos;
drop policy if exists "ver items de mis pedidos" on public.pedido_items;
drop policy if exists "ver mi entrega" on public.pedido_entrega;
drop policy if exists "ver mensajes de mis pedidos" on public.mensajes;
drop policy if exists "escribir en mis pedidos" on public.mensajes;

create policy "ver mis pedidos" on public.pedidos
  for select using (auth.uid() in (comprador_id, vendedor_id));
create policy "ver items de mis pedidos" on public.pedido_items
  for select using (exists (select 1 from public.pedidos p where p.id = pedido_id));
create policy "ver mi entrega" on public.pedido_entrega
  for select using (exists (select 1 from public.pedidos p where p.id = pedido_id and p.comprador_id = auth.uid()));
create policy "ver mensajes de mis pedidos" on public.mensajes
  for select using (exists (select 1 from public.pedidos p where p.id = pedido_id));
create policy "escribir en mis pedidos" on public.mensajes
  for insert with check (
    autor_id = auth.uid()
    and exists (select 1 from public.pedidos p where p.id = pedido_id and p.estado <> 'cancelado')
  );

-- El chat no permite compartir teléfonos, WhatsApp, correos ni enlaces: todo se queda en AKOMO.
create or replace function public.filtrar_mensaje()
returns trigger
language plpgsql
as $$
begin
  if new.texto ~ '(\d[ .\-]*){7,}'
     or lower(new.texto) ~ '(wa\.me|whatsapp|telegram|t\.me|https?://|www\.|@[a-z0-9_.-]+\.[a-z]{2,})' then
    raise exception 'CONTACTO_EXTERNO';
  end if;
  return new;
end;
$$;

drop trigger if exists filtrar_mensaje_antes on public.mensajes;
create trigger filtrar_mensaje_antes
  before insert on public.mensajes
  for each row execute function public.filtrar_mensaje();

-- Crear pedidos: los precios y el stock se toman SIEMPRE de la base de datos, nunca del navegador.
create or replace function public.crear_pedido(p_items jsonb, p_direccion text, p_referencia text, p_telefono text)
returns uuid[]
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  lineas jsonb;
  v record;
  tot numeric;
  nuevo uuid;
  ids uuid[] := '{}';
  n int;
  esperadas int;
begin
  if uid is null then raise exception 'SIN_SESION'; end if;
  if coalesce(trim(p_direccion), '') = '' or coalesce(trim(p_telefono), '') = '' then
    raise exception 'FALTAN_DATOS';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'CARRITO_VACIO';
  end if;

  select jsonb_agg(jsonb_build_object('pid', x.pid, 'cant', x.cant)) into lineas
  from (
    select (e ->> 'producto_id')::uuid as pid, sum(greatest((e ->> 'cantidad')::int, 1)) as cant
    from jsonb_array_elements(p_items) e
    group by 1
  ) x;

  if exists (
    select 1 from jsonb_to_recordset(lineas) as a(pid uuid, cant int)
    left join public.productos p on p.id = a.pid
    where p.id is null or not p.activo
  ) then raise exception 'PRODUCTO_NO_DISPONIBLE'; end if;

  if exists (
    select 1 from jsonb_to_recordset(lineas) as a(pid uuid, cant int)
    join public.productos p on p.id = a.pid where p.vendedor_id = uid
  ) then raise exception 'PRODUCTO_PROPIO'; end if;

  for v in
    select p.vendedor_id
    from jsonb_to_recordset(lineas) as a(pid uuid, cant int)
    join public.productos p on p.id = a.pid
    group by p.vendedor_id
  loop
    select sum(p.precio * a.cant), count(*) into tot, esperadas
    from jsonb_to_recordset(lineas) as a(pid uuid, cant int)
    join public.productos p on p.id = a.pid
    where p.vendedor_id = v.vendedor_id;

    -- Reserva el stock en el mismo instante (si alguien compró antes, falla y no se crea nada).
    update public.productos p set stock = p.stock - a.cant
    from jsonb_to_recordset(lineas) as a(pid uuid, cant int)
    where p.id = a.pid and p.vendedor_id = v.vendedor_id and p.stock >= a.cant;
    get diagnostics n = row_count;
    if n <> esperadas then raise exception 'SIN_STOCK'; end if;

    insert into public.pedidos (comprador_id, vendedor_id, total)
    values (uid, v.vendedor_id, tot)
    returning id into nuevo;

    insert into public.pedido_items (pedido_id, producto_id, titulo, precio, cantidad, foto)
    select nuevo, p.id, p.titulo, p.precio, a.cant, p.fotos[1]
    from jsonb_to_recordset(lineas) as a(pid uuid, cant int)
    join public.productos p on p.id = a.pid
    where p.vendedor_id = v.vendedor_id;

    insert into public.pedido_entrega (pedido_id, direccion, referencia, telefono)
    values (nuevo, trim(p_direccion), nullif(trim(coalesce(p_referencia, '')), ''), trim(p_telefono));

    ids := ids || nuevo;
  end loop;

  return ids;
end;
$$;

-- Cambios de estado permitidos para vendedor y comprador (el resto lo hará AKOMO desde su panel).
create or replace function public.cambiar_estado_pedido(p_id uuid, p_estado text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  ped public.pedidos%rowtype;
begin
  select * into ped from public.pedidos where id = p_id for update;
  if not found then raise exception 'NO_ENCONTRADO'; end if;

  if uid = ped.vendedor_id
     and ((ped.estado = 'pagado' and p_estado = 'preparando')
       or (ped.estado = 'preparando' and p_estado = 'listo')) then
    null;
  elsif uid = ped.comprador_id
     and ((ped.estado = 'entregado' and p_estado = 'completado')
       or (ped.estado = 'pendiente' and p_estado = 'cancelado')) then
    null;
  else
    raise exception 'TRANSICION_NO_PERMITIDA';
  end if;

  if p_estado = 'cancelado' then
    update public.productos pr set stock = pr.stock + i.cantidad
    from public.pedido_items i
    where i.pedido_id = p_id and pr.id = i.producto_id;
  end if;

  update public.pedidos
  set estado = p_estado,
      updated_at = now(),
      completado_at = case when p_estado = 'completado' then now() else completado_at end
  where id = p_id;
end;
$$;

-- ============ PAGOS, COMISIÓN Y SALDO (paso 3) ============
alter table public.pedidos add column if not exists comision numeric(10, 2);
alter table public.pedidos add column if not exists neto_vendedor numeric(10, 2);
alter table public.pedidos add column if not exists pagado_at timestamptz;
alter table public.pedidos add column if not exists completado_at timestamptz;

-- Datos para pagarle al vendedor (privados, solo su dueño y AKOMO).
alter table public.perfiles_privados add column if not exists cobro_banco text;
alter table public.perfiles_privados add column if not exists cobro_tipo text;
alter table public.perfiles_privados add column if not exists cobro_cuenta text;
alter table public.perfiles_privados add column if not exists cobro_titular text;
alter table public.perfiles_privados add column if not exists cobro_documento text;

-- Configuración de AKOMO (una sola fila). La comisión se define aquí, sin tocar código.
create table if not exists public.configuracion (
  id int primary key default 1 check (id = 1),
  comision_pct numeric(5, 2) not null default 10 check (comision_pct between 0 and 100),
  -- 'simulado' = botón de pago de prueba. Cambiar a 'deuna' cuando el pago real esté conectado.
  modo_pago text not null default 'simulado' check (modo_pago in ('simulado', 'deuna'))
);
insert into public.configuracion (id) values (1) on conflict (id) do nothing;
alter table public.configuracion enable row level security;
drop policy if exists "config visible para todos" on public.configuracion;
create policy "config visible para todos" on public.configuracion for select using (true);

-- Registro de cada pago recibido.
create table if not exists public.pagos (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos (id),
  proveedor text not null,
  referencia text not null,
  monto numeric(10, 2) not null,
  estado text not null check (estado in ('aprobado', 'requiere_reembolso', 'reembolsado')),
  created_at timestamptz not null default now(),
  unique (proveedor, referencia)
);
alter table public.pagos enable row level security;
drop policy if exists "ver mis pagos" on public.pagos;
create policy "ver mis pagos" on public.pagos
  for select using (exists (select 1 from public.pedidos p where p.id = pedido_id and p.comprador_id = auth.uid()));

-- Retiros: el vendedor pide cobrar su saldo disponible; AKOMO transfiere y lo marca como pagado.
create table if not exists public.retiros (
  id uuid primary key default gen_random_uuid(),
  vendedor_id uuid not null references public.profiles (id),
  monto numeric(10, 2) not null check (monto > 0),
  cuenta text not null,
  estado text not null default 'solicitado' check (estado in ('solicitado', 'pagado', 'rechazado')),
  created_at timestamptz not null default now(),
  pagado_at timestamptz
);
alter table public.retiros enable row level security;
drop policy if exists "ver mis retiros" on public.retiros;
create policy "ver mis retiros" on public.retiros for select using (auth.uid() = vendedor_id);

-- Saldo del vendedor, calculado siempre desde los pedidos y retiros (no hay un número editable a mano).
--   retenido   = ventas pagadas que aún no se confirman como recibidas
--   disponible = ventas completadas - retiros pedidos o pagados
create or replace function public.calcular_saldo(p_vendedor uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'retenido', coalesce((select sum(neto_vendedor) from pedidos
        where vendedor_id = p_vendedor and estado in ('pagado','preparando','listo','en_camino','entregado')), 0),
    'completado', coalesce((select sum(neto_vendedor) from pedidos
        where vendedor_id = p_vendedor and estado = 'completado'), 0),
    'solicitado', coalesce((select sum(monto) from retiros where vendedor_id = p_vendedor and estado = 'solicitado'), 0),
    'retirado', coalesce((select sum(monto) from retiros where vendedor_id = p_vendedor and estado = 'pagado'), 0),
    'disponible', coalesce((select sum(neto_vendedor) from pedidos
        where vendedor_id = p_vendedor and estado = 'completado'), 0)
      - coalesce((select sum(monto) from retiros where vendedor_id = p_vendedor and estado in ('solicitado','pagado')), 0)
  );
$$;

create or replace function public.mi_saldo()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select public.calcular_saldo(auth.uid());
$$;

-- Un pago aprobado entra a AKOMO: el pedido pasa a "pagado" y se calcula la comisión.
-- Solo la puede llamar el servidor (webhook de DeUna), nunca el navegador. Es seguro llamarla dos veces.
create or replace function public.registrar_pago_aprobado(p_pedido uuid, p_proveedor text, p_ref text, p_monto numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ped public.pedidos%rowtype;
  pct numeric;
  com numeric;
begin
  select * into ped from public.pedidos where id = p_pedido for update;
  if not found then raise exception 'NO_ENCONTRADO'; end if;

  if exists (select 1 from public.pagos where proveedor = p_proveedor and referencia = p_ref) then
    return; -- aviso repetido del proveedor
  end if;

  if round(p_monto, 2) <> ped.total then raise exception 'MONTO_INCORRECTO'; end if;

  if ped.estado <> 'pendiente' then
    -- Llegó un pago para un pedido ya cancelado o vencido: se guarda para devolver el dinero.
    insert into public.pagos (pedido_id, proveedor, referencia, monto, estado)
    values (p_pedido, p_proveedor, p_ref, round(p_monto, 2), 'requiere_reembolso');
    return;
  end if;

  select comision_pct into pct from public.configuracion where id = 1;
  com := round(ped.total * pct / 100, 2);

  insert into public.pagos (pedido_id, proveedor, referencia, monto, estado)
  values (p_pedido, p_proveedor, p_ref, round(p_monto, 2), 'aprobado');

  update public.pedidos
  set estado = 'pagado', comision = com, neto_vendedor = ped.total - com,
      pagado_at = now(), updated_at = now()
  where id = p_pedido;
end;
$$;

-- Pago de PRUEBA: solo funciona mientras configuracion.modo_pago = 'simulado'.
create or replace function public.simular_pago(p_pedido uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ped public.pedidos%rowtype;
begin
  if (select modo_pago from public.configuracion where id = 1) <> 'simulado' then
    raise exception 'PAGO_SIMULADO_APAGADO';
  end if;
  select * into ped from public.pedidos where id = p_pedido;
  if not found or ped.comprador_id <> auth.uid() then raise exception 'NO_ENCONTRADO'; end if;
  perform public.registrar_pago_aprobado(p_pedido, 'simulado', 'SIM-' || gen_random_uuid()::text, ped.total);
end;
$$;

-- Pedidos sin pagar durante 30 minutos se cancelan y devuelven el stock.
create or replace function public.expirar_pedidos_pendientes()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  n int := 0;
  r record;
begin
  for r in select id from public.pedidos
           where estado = 'pendiente' and created_at < now() - interval '30 minutes'
           for update skip locked
  loop
    update public.productos pr set stock = pr.stock + i.cantidad
    from public.pedido_items i where i.pedido_id = r.id and pr.id = i.producto_id;
    update public.pedidos set estado = 'cancelado', updated_at = now() where id = r.id;
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- El vendedor pide retirar su saldo disponible (mínimo $5) a la cuenta que registró.
create or replace function public.solicitar_retiro(p_monto numeric)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  priv public.perfiles_privados%rowtype;
  disp numeric;
  nuevo uuid;
begin
  if uid is null then raise exception 'SIN_SESION'; end if;
  select * into priv from public.perfiles_privados where id = uid;
  if not found or coalesce(priv.cobro_banco, '') = '' or coalesce(priv.cobro_cuenta, '') = ''
     or coalesce(priv.cobro_titular, '') = '' or coalesce(priv.cobro_documento, '') = '' then
    raise exception 'FALTAN_DATOS_COBRO';
  end if;
  disp := (public.calcular_saldo(uid) ->> 'disponible')::numeric;
  if p_monto < 5 then raise exception 'RETIRO_MINIMO'; end if;
  if p_monto > disp then raise exception 'SALDO_INSUFICIENTE'; end if;

  insert into public.retiros (vendedor_id, monto, cuenta)
  values (uid, round(p_monto, 2),
    priv.cobro_banco || ' · ' || coalesce(priv.cobro_tipo, '') || ' · ' || priv.cobro_cuenta
    || ' · ' || priv.cobro_titular || ' · ' || priv.cobro_documento)
  returning id into nuevo;
  return nuevo;
end;
$$;

revoke all on function public.registrar_pago_aprobado(uuid, text, text, numeric) from public, anon, authenticated;
revoke all on function public.expirar_pedidos_pendientes() from public, anon, authenticated;
revoke all on function public.calcular_saldo(uuid) from public, anon, authenticated;
revoke all on function public.simular_pago(uuid) from public, anon;
revoke all on function public.mi_saldo() from public, anon;
revoke all on function public.solicitar_retiro(numeric) from public, anon;
grant execute on function public.registrar_pago_aprobado(uuid, text, text, numeric) to service_role;
grant execute on function public.expirar_pedidos_pendientes() to service_role;
grant execute on function public.simular_pago(uuid) to authenticated;
grant execute on function public.mi_saldo() to authenticated;
grant execute on function public.solicitar_retiro(numeric) to authenticated;

-- Para que los pedidos sin pagar venzan solos: activa la extensión pg_cron (Database -> Extensions) y ejecuta:
-- select cron.schedule('expirar-pedidos', '*/10 * * * *', $cron$ select public.expirar_pedidos_pendientes(); $cron$);

revoke all on function public.crear_pedido(jsonb, text, text, text) from public, anon;
revoke all on function public.cambiar_estado_pedido(uuid, text) from public, anon;
grant execute on function public.crear_pedido(jsonb, text, text, text) to authenticated;
grant execute on function public.cambiar_estado_pedido(uuid, text) to authenticated;

-- ============ ADMINISTRACIÓN DE AKOMO (paso 4) ============
alter table public.pedidos add column if not exists repartidor text;
alter table public.pedidos add column if not exists entregado_at timestamptz;

-- Quién es administrador. Nadie se puede agregar desde la web: solo desde el SQL Editor de Supabase.
create table if not exists public.administradores (
  id uuid primary key references public.profiles (id) on delete cascade
);
alter table public.administradores enable row level security;
drop policy if exists "ver si soy admin" on public.administradores;
create policy "ver si soy admin" on public.administradores for select using (auth.uid() = id);

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.administradores where id = auth.uid());
$$;

-- Los administradores pueden LEER todo lo necesario para operar (nunca escriben directo: usan las funciones de abajo).
drop policy if exists "admin ve pedidos" on public.pedidos;
drop policy if exists "admin ve items" on public.pedido_items;
drop policy if exists "admin ve entregas" on public.pedido_entrega;
drop policy if exists "admin ve mensajes" on public.mensajes;
drop policy if exists "admin ve pagos" on public.pagos;
drop policy if exists "admin ve retiros" on public.retiros;
drop policy if exists "admin ve datos privados" on public.perfiles_privados;
create policy "admin ve pedidos" on public.pedidos for select using (public.es_admin());
create policy "admin ve items" on public.pedido_items for select using (public.es_admin());
create policy "admin ve entregas" on public.pedido_entrega for select using (public.es_admin());
create policy "admin ve mensajes" on public.mensajes for select using (public.es_admin());
create policy "admin ve pagos" on public.pagos for select using (public.es_admin());
create policy "admin ve retiros" on public.retiros for select using (public.es_admin());
create policy "admin ve datos privados" on public.perfiles_privados for select using (public.es_admin());

-- Números del negocio para el resumen.
create or replace function public.admin_resumen()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare r jsonb;
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  select jsonb_build_object(
    'por_preparar',      count(*) filter (where estado = 'pagado'),
    'por_recoger',       count(*) filter (where estado = 'listo'),
    'en_camino',         count(*) filter (where estado = 'en_camino'),
    'por_confirmar',     count(*) filter (where estado = 'entregado'),
    'ventas_total',      coalesce(sum(total) filter (where estado not in ('pendiente', 'cancelado')), 0),
    'comisiones_ganadas',    coalesce(sum(comision) filter (where estado = 'completado'), 0),
    'comisiones_pendientes', coalesce(sum(comision) filter (where estado in ('pagado','preparando','listo','en_camino','entregado')), 0),
    'retenido_vendedores',   coalesce(sum(neto_vendedor) filter (where estado in ('pagado','preparando','listo','en_camino','entregado')), 0)
  ) into r from public.pedidos;

  r := r || jsonb_build_object(
    'retiros_pendientes_n', (select count(*) from public.retiros where estado = 'solicitado'),
    'retiros_pendientes_monto', (select coalesce(sum(monto), 0) from public.retiros where estado = 'solicitado'),
    'reembolsos_pendientes', (select count(*) from public.pagos where estado = 'requiere_reembolso'),
    'comision_pct', (select comision_pct from public.configuracion where id = 1),
    'modo_pago', (select modo_pago from public.configuracion where id = 1)
  );
  return r;
end;
$$;

-- Entregas: listo -> en camino (con repartidor) -> entregado -> completado (libera el pago al vendedor).
-- El repartidor se elige de la lista de repartidores con cuenta. La entrega normal la confirma el repartidor escaneando
-- el QR del comprador (confirmar_entrega); el administrador solo marca "entregado" a mano como respaldo.
drop function if exists public.admin_cambiar_estado(uuid, text, text);
create or replace function public.admin_cambiar_estado(p_id uuid, p_estado text, p_repartidor uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ped public.pedidos%rowtype;
  rep uuid;
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  select * into ped from public.pedidos where id = p_id for update;
  if not found then raise exception 'NO_ENCONTRADO'; end if;

  if not ((ped.estado = 'listo' and p_estado = 'en_camino')
       or (ped.estado = 'en_camino' and p_estado = 'entregado')
       or (ped.estado = 'entregado' and p_estado = 'completado')) then
    raise exception 'TRANSICION_NO_PERMITIDA';
  end if;

  if p_estado = 'en_camino' then
    rep := coalesce(p_repartidor, ped.repartidor_id);
    if rep is null or not exists (select 1 from public.repartidores where id = rep and activo) then
      raise exception 'REPARTIDOR_REQUERIDO';
    end if;
  end if;

  update public.pedidos
  set estado = p_estado,
      repartidor_id = case when p_estado = 'en_camino' then rep else repartidor_id end,
      repartidor = case when p_estado = 'en_camino'
                        then coalesce((select nullif(trim(coalesce(nombre, '')), '') from public.profiles where id = rep), 'Repartidor AKOMO')
                        else repartidor end,
      entregado_at = case when p_estado = 'entregado' then now() else entregado_at end,
      entregado_por = case when p_estado = 'entregado' then auth.uid() else entregado_por end,
      completado_at = case when p_estado = 'completado' then now() else completado_at end,
      updated_at = now()
  where id = p_id;

  if p_estado = 'entregado' then
    update public.pedido_qr set usado_at = coalesce(usado_at, now()) where pedido_id = p_id;
  end if;
end;
$$;

-- Cancelar un pedido (aún no entregado). Devuelve el stock; si ya estaba pagado, queda marcado para reembolsar.
create or replace function public.admin_cancelar_pedido(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare ped public.pedidos%rowtype;
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  select * into ped from public.pedidos where id = p_id for update;
  if not found then raise exception 'NO_ENCONTRADO'; end if;
  if ped.estado in ('entregado', 'completado', 'cancelado') then raise exception 'TRANSICION_NO_PERMITIDA'; end if;

  update public.productos pr set stock = pr.stock + i.cantidad
  from public.pedido_items i where i.pedido_id = p_id and pr.id = i.producto_id;

  update public.pagos set estado = 'requiere_reembolso' where pedido_id = p_id and estado = 'aprobado';
  update public.pedidos set estado = 'cancelado', updated_at = now() where id = p_id;
end;
$$;

-- Después de devolver el dinero al cliente en DeUna, se marca aquí.
create or replace function public.admin_marcar_reembolsado(p_pago bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  update public.pagos set estado = 'reembolsado' where id = p_pago and estado = 'requiere_reembolso';
  if not found then raise exception 'NO_ENCONTRADO'; end if;
end;
$$;

-- Retiros de vendedores: después de transferir, se marca como pagado (o se rechaza y el saldo vuelve a estar disponible).
create or replace function public.admin_resolver_retiro(p_id uuid, p_estado text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  if p_estado not in ('pagado', 'rechazado') then raise exception 'TRANSICION_NO_PERMITIDA'; end if;
  update public.retiros
  set estado = p_estado, pagado_at = case when p_estado = 'pagado' then now() else null end
  where id = p_id and estado = 'solicitado';
  if not found then raise exception 'RETIRO_NO_PENDIENTE'; end if;
end;
$$;

create or replace function public.admin_set_comision(p_pct numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  if p_pct < 0 or p_pct > 100 then raise exception 'COMISION_INVALIDA'; end if;
  update public.configuracion set comision_pct = p_pct where id = 1;
end;
$$;

-- Si el cliente no confirma la recepción en 3 días desde la entrega, el pedido se completa solo.
create or replace function public.autocompletar_pedidos()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare n int;
begin
  update public.pedidos
  set estado = 'completado', completado_at = now(), updated_at = now()
  where estado = 'entregado' and entregado_at < now() - interval '3 days';
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.es_admin() from public, anon;
revoke all on function public.admin_resumen() from public, anon;
revoke all on function public.admin_cambiar_estado(uuid, text, uuid) from public, anon;
revoke all on function public.admin_cancelar_pedido(uuid) from public, anon;
revoke all on function public.admin_marcar_reembolsado(bigint) from public, anon;
revoke all on function public.admin_resolver_retiro(uuid, text) from public, anon;
revoke all on function public.admin_set_comision(numeric) from public, anon;
revoke all on function public.autocompletar_pedidos() from public, anon, authenticated;
grant execute on function public.es_admin() to authenticated;
grant execute on function public.admin_resumen() to authenticated;
grant execute on function public.admin_cambiar_estado(uuid, text, uuid) to authenticated;
grant execute on function public.admin_cancelar_pedido(uuid) to authenticated;
grant execute on function public.admin_marcar_reembolsado(bigint) to authenticated;
grant execute on function public.admin_resolver_retiro(uuid, text) to authenticated;
grant execute on function public.admin_set_comision(numeric) to authenticated;
grant execute on function public.autocompletar_pedidos() to service_role;
grant select on public.administradores to authenticated;

-- Con pg_cron activado, agrega también:
-- select cron.schedule('autocompletar-pedidos', '0 * * * *', $cron$ select public.autocompletar_pedidos(); $cron$);

-- Para crear al primer administrador (cambia el correo por el tuyo y ejecútalo UNA vez en el SQL Editor):
-- insert into public.administradores (id) select id from auth.users where email = 'tu@correo.com';

-- ============ ENTREGAS CON REPARTIDOR Y QR (paso 5) ============
-- Los repartidores son personas de AKOMO con su propia cuenta. El administrador las agrega por correo.
create table if not exists public.repartidores (
  id uuid primary key references public.profiles (id) on delete cascade,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.repartidores enable row level security;
drop policy if exists "ver si soy repartidor" on public.repartidores;
drop policy if exists "admin ve repartidores" on public.repartidores;
create policy "ver si soy repartidor" on public.repartidores for select using (auth.uid() = id);
create policy "admin ve repartidores" on public.repartidores for select using (public.es_admin());

create or replace function public.es_repartidor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.repartidores where id = auth.uid() and activo);
$$;

alter table public.pedidos add column if not exists repartidor_id uuid references public.profiles (id);
alter table public.pedidos add column if not exists entregado_por uuid references public.profiles (id);
create index if not exists pedidos_repartidor on public.pedidos (repartidor_id, estado);

-- El repartidor ve SOLO los pedidos que le asignaron (y la dirección/teléfono de esos pedidos).
drop policy if exists "repartidor ve sus pedidos" on public.pedidos;
drop policy if exists "repartidor ve entrega" on public.pedido_entrega;
create policy "repartidor ve sus pedidos" on public.pedidos for select using (repartidor_id = auth.uid());
create policy "repartidor ve entrega" on public.pedido_entrega
  for select using (exists (select 1 from public.pedidos p where p.id = pedido_id and p.repartidor_id = auth.uid()));

-- Código de entrega de cada pedido. SOLO lo ve el comprador (ni el vendedor ni el repartidor pueden leerlo):
-- el repartidor lo recibe escaneando el QR del comprador, y la validación ocurre dentro de confirmar_entrega.
create table if not exists public.pedido_qr (
  pedido_id uuid primary key references public.pedidos (id) on delete cascade,
  token text not null unique,
  codigo text not null,
  intentos int not null default 0,
  usado_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.pedido_qr enable row level security;
drop policy if exists "comprador ve su qr" on public.pedido_qr;
create policy "comprador ve su qr" on public.pedido_qr
  for select using (exists (select 1 from public.pedidos p where p.id = pedido_id and p.comprador_id = auth.uid()));

-- Al pasar a "en camino" se genera el QR (token largo y aleatorio, de un solo uso) y un código de respaldo de 6 dígitos.
create or replace function public.crear_qr_entrega()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.estado = 'en_camino' and old.estado is distinct from 'en_camino' then
    insert into public.pedido_qr (pedido_id, token, codigo)
    values (
      new.id,
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 1000000)::text, 6, '0')
    )
    on conflict (pedido_id) do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists crear_qr_entrega_trg on public.pedidos;
create trigger crear_qr_entrega_trg after update of estado on public.pedidos
  for each row execute function public.crear_qr_entrega();

-- El repartidor confirma la entrega: con el QR (p_token) o, si falla la cámara, con el pedido + código de 6 dígitos.
-- Devuelve {ok:true, numero} o {ok:false, error:'...'} (no lanza error para poder contar los intentos fallidos).
create or replace function public.confirmar_entrega(p_token text default null, p_pedido uuid default null, p_codigo text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  q public.pedido_qr%rowtype;
  ped public.pedidos%rowtype;
begin
  if uid is null or not public.es_repartidor() then raise exception 'NO_REPARTIDOR'; end if;

  if coalesce(p_token, '') <> '' then
    select * into q from public.pedido_qr where token = p_token for update;
  elsif p_pedido is not null and coalesce(p_codigo, '') <> '' then
    select * into q from public.pedido_qr where pedido_id = p_pedido for update;
  else
    return jsonb_build_object('ok', false, 'error', 'CODIGO_INVALIDO');
  end if;
  if not found then return jsonb_build_object('ok', false, 'error', 'CODIGO_INVALIDO'); end if;

  select * into ped from public.pedidos where id = q.pedido_id for update;
  if ped.repartidor_id is distinct from uid then
    return jsonb_build_object('ok', false, 'error', 'NO_ASIGNADO');
  end if;
  if q.usado_at is not null or ped.estado <> 'en_camino' then
    return jsonb_build_object('ok', false, 'error', 'YA_ENTREGADO');
  end if;

  if coalesce(p_token, '') = '' then
    if q.intentos >= 5 then return jsonb_build_object('ok', false, 'error', 'DEMASIADOS_INTENTOS'); end if;
    if q.codigo <> trim(p_codigo) then
      update public.pedido_qr set intentos = intentos + 1 where pedido_id = q.pedido_id;
      return jsonb_build_object('ok', false, 'error', 'CODIGO_INVALIDO');
    end if;
  end if;

  update public.pedidos
  set estado = 'entregado', entregado_at = now(), entregado_por = uid, updated_at = now()
  where id = ped.id;
  update public.pedido_qr set usado_at = now() where pedido_id = q.pedido_id;
  return jsonb_build_object('ok', true, 'numero', ped.numero);
end;
$$;

-- Administración de repartidores.
create or replace function public.admin_agregar_repartidor(p_correo text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare uid uuid;
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(p_correo)) limit 1;
  if uid is null or not exists (select 1 from public.profiles where id = uid) then raise exception 'USUARIO_NO_ENCONTRADO'; end if;
  insert into public.repartidores (id, activo) values (uid, true)
  on conflict (id) do update set activo = true;
end;
$$;

create or replace function public.admin_set_repartidor_activo(p_id uuid, p_activo boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  update public.repartidores set activo = p_activo where id = p_id;
end;
$$;

create or replace function public.admin_listar_repartidores()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id,
      'nombre', coalesce(nullif(trim(coalesce(p.nombre, '')), ''), 'Sin nombre'),
      'correo', u.email,
      'activo', r.activo,
      'en_camino', (select count(*) from public.pedidos x where x.repartidor_id = r.id and x.estado = 'en_camino')
    ) order by r.created_at)
    from public.repartidores r
    join public.profiles p on p.id = r.id
    left join auth.users u on u.id = r.id
  ), '[]'::jsonb);
end;
$$;

-- Cambiar de repartidor un pedido que ya va en camino (ej. si el repartidor no puede continuar).
create or replace function public.admin_reasignar_repartidor(p_id uuid, p_repartidor uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.es_admin() then raise exception 'SIN_PERMISO'; end if;
  if not exists (select 1 from public.repartidores where id = p_repartidor and activo) then raise exception 'REPARTIDOR_REQUERIDO'; end if;
  update public.pedidos
  set repartidor_id = p_repartidor,
      repartidor = coalesce((select nullif(trim(coalesce(nombre, '')), '') from public.profiles where id = p_repartidor), 'Repartidor AKOMO'),
      updated_at = now()
  where id = p_id and estado = 'en_camino';
  if not found then raise exception 'TRANSICION_NO_PERMITIDA'; end if;
end;
$$;

revoke all on function public.es_repartidor() from public, anon;
revoke all on function public.confirmar_entrega(text, uuid, text) from public, anon;
revoke all on function public.admin_agregar_repartidor(text) from public, anon;
revoke all on function public.admin_set_repartidor_activo(uuid, boolean) from public, anon;
revoke all on function public.admin_listar_repartidores() from public, anon;
revoke all on function public.admin_reasignar_repartidor(uuid, uuid) from public, anon;
revoke all on function public.crear_qr_entrega() from public, anon, authenticated;
grant execute on function public.es_repartidor() to authenticated;
grant execute on function public.confirmar_entrega(text, uuid, text) to authenticated;
grant execute on function public.admin_agregar_repartidor(text) to authenticated;
grant execute on function public.admin_set_repartidor_activo(uuid, boolean) to authenticated;
grant execute on function public.admin_listar_repartidores() to authenticated;
grant execute on function public.admin_reasignar_repartidor(uuid, uuid) to authenticated;
grant select on public.repartidores, public.pedido_qr to authenticated;

-- ============ PERMISOS PARA LA WEB (Data API) ============
-- En proyectos nuevos de Supabase las tablas NO se exponen solas: hay que dar permiso.
-- Las reglas de seguridad (RLS) de arriba siguen decidiendo qué filas ve o cambia cada usuario.
grant usage on schema public to anon, authenticated;
grant select on public.categorias, public.profiles, public.productos to anon, authenticated;
grant select, insert, update on public.perfiles_privados to authenticated;
grant select on public.pedidos, public.pedido_items, public.pedido_entrega to authenticated;
grant select, insert on public.mensajes to authenticated;
grant select on public.configuracion to anon, authenticated;
grant select on public.pagos, public.retiros to authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.productos to authenticated;
notify pgrst, 'reload schema';

-- ============ COMPROBACIÓN ============
-- Al final debe mostrarte 16 en "categorias".
select
  (select count(*) from public.categorias) as categorias,
  (select count(*) from public.profiles)   as perfiles,
  (select count(*) from public.productos)  as productos,
  (select count(*) from public.pedidos)    as pedidos;

-- PARA PROBAR sin DeUna: el botón "Pagar (prueba)" del pedido funciona mientras configuracion.modo_pago = 'simulado'.
-- Para marcar un pedido como entregado a mano:  update public.pedidos set estado = 'entregado' where numero = 1;
