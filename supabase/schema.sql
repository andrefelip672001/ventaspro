-- VentasPro: base de datos inicial
-- Pégalo completo en Supabase -> SQL Editor -> New query -> Run.
-- Es seguro ejecutarlo una sola vez. Si lo corres de nuevo dará avisos de "ya existe".

-- ============ PERFILES (uno por usuario registrado) ============
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text,
  nombre_tienda text,
  whatsapp text,
  ciudad text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Los datos de la tienda son públicos (se muestran en la ficha del producto).
create policy "perfiles visibles para todos" on public.profiles
  for select using (true);
create policy "crear mi perfil" on public.profiles
  for insert with check (auth.uid() = id);
create policy "editar mi perfil" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Al registrarse un usuario, se crea su perfil automáticamente.
create function public.crear_perfil()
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
  );
  return new;
end;
$$;

create trigger al_registrarse
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- ============ CATEGORÍAS ============
create table public.categorias (
  id serial primary key,
  slug text not null unique,
  nombre text not null,
  icono text not null default 'package',
  orden int not null default 0
);

alter table public.categorias enable row level security;

create policy "categorias visibles para todos" on public.categorias
  for select using (true);

insert into public.categorias (slug, nombre, icono, orden) values
  ('frenos',     'Frenos',      'disc',    1),
  ('motor',      'Motor',       'cog',     2),
  ('suspension', 'Suspensión',  'waves',   3),
  ('electrico',  'Eléctrico',   'zap',     4),
  ('filtros',    'Filtros',     'filter',  5),
  ('carroceria', 'Carrocería',  'car',     6),
  ('accesorios', 'Accesorios',  'package', 7),
  ('otros',      'Otros productos', 'plus', 99);

-- ============ PRODUCTOS ============
create table public.productos (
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

create index productos_activo_fecha on public.productos (activo, created_at desc);
create index productos_categoria on public.productos (categoria_id);
create index productos_vendedor on public.productos (vendedor_id);

alter table public.productos enable row level security;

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

create policy "fotos visibles para todos" on storage.objects
  for select using (bucket_id = 'productos');

-- Cada usuario solo puede subir/borrar dentro de su propia carpeta (su id).
create policy "subir fotos en mi carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'productos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "borrar fotos de mi carpeta" on storage.objects
  for delete to authenticated
  using (bucket_id = 'productos' and (storage.foldername(name))[1] = auth.uid()::text);
