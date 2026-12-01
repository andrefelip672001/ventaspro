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

-- ============ PERMISOS PARA LA WEB (Data API) ============
-- En proyectos nuevos de Supabase las tablas NO se exponen solas: hay que dar permiso.
-- Las reglas de seguridad (RLS) de arriba siguen decidiendo qué filas ve o cambia cada usuario.
grant usage on schema public to anon, authenticated;
grant select on public.categorias, public.profiles, public.productos to anon, authenticated;
grant select, insert, update on public.perfiles_privados to authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.productos to authenticated;
notify pgrst, 'reload schema';

-- ============ COMPROBACIÓN ============
-- Al final debe mostrarte 16 en "categorias".
select
  (select count(*) from public.categorias) as categorias,
  (select count(*) from public.profiles)   as perfiles,
  (select count(*) from public.productos)  as productos;
