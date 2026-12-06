-- Vehigo: live trip tracking & Palembang geofencing (0019)
-- Jalankan setelah 0018.

create table if not exists public.trip_locations (
  order_id uuid primary key references public.orders (id) on delete cascade,
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  renter_id uuid not null references public.profiles (id) on delete cascade,
  mitra_id uuid not null references public.profiles (id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  heading double precision,
  speed double precision,
  is_inside_geofence boolean not null default true,
  zone_name text not null default 'Palembang',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trip_locations_mitra_idx on public.trip_locations (mitra_id, updated_at desc);
create index if not exists trip_locations_renter_idx on public.trip_locations (renter_id);

drop trigger if exists set_updated_at on public.trip_locations;
create trigger set_updated_at
before update on public.trip_locations
for each row execute function public.set_updated_at();

create table if not exists public.geofence_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  event_type text not null check (event_type in ('exit_zone', 'enter_zone', 'signal_lost')),
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamptz not null default now()
);

create index if not exists geofence_events_order_idx on public.geofence_events (order_id, created_at desc);

alter table public.trip_locations enable row level security;
alter table public.geofence_events enable row level security;

-- Penyewa hanya dapat membaca lokasi pesanannya sendiri.
drop policy if exists trip_locations_select_renter on public.trip_locations;
create policy trip_locations_select_renter on public.trip_locations
  for select to authenticated
  using (renter_id = auth.uid());

-- Mitra hanya dapat membaca lokasi seluruh pesanan aktif/riwayat armadanya.
drop policy if exists trip_locations_select_mitra on public.trip_locations;
create policy trip_locations_select_mitra on public.trip_locations
  for select to authenticated
  using (mitra_id = auth.uid() or public.is_admin());

-- Penyewa hanya dapat menulis lokasi untuk pesanan miliknya yang sedang berlangsung.
drop policy if exists trip_locations_insert_renter on public.trip_locations;
create policy trip_locations_insert_renter on public.trip_locations
  for insert to authenticated
  with check (
    renter_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.renter_id = auth.uid()
        and o.mitra_id = mitra_id
        and o.vehicle_id = vehicle_id
        and o.status = 'berlangsung'
    )
  );

drop policy if exists trip_locations_update_renter on public.trip_locations;
create policy trip_locations_update_renter on public.trip_locations
  for update to authenticated
  using (renter_id = auth.uid())
  with check (
    renter_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.renter_id = auth.uid()
        and o.mitra_id = mitra_id
        and o.vehicle_id = vehicle_id
        and o.status = 'berlangsung'
    )
  );

drop policy if exists geofence_events_select on public.geofence_events;
create policy geofence_events_select on public.geofence_events
  for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id
      and (o.renter_id = auth.uid() or o.mitra_id = auth.uid() or public.is_admin())
  ));

drop policy if exists geofence_events_insert on public.geofence_events;
create policy geofence_events_insert on public.geofence_events
  for insert to authenticated
  with check (exists (
    select 1 from public.orders o
    where o.id = order_id
      and o.renter_id = auth.uid()
      and o.status = 'berlangsung'
  ));

create or replace function public.notify_geofence_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_order public.orders;
begin
  select * into target_order from public.orders where id = new.order_id;
  if target_order.id is null then
    return new;
  end if;

  if new.event_type = 'exit_zone' then
    insert into public.notifications (user_id, title, body, type, link_type, link_id, category)
    values (
      target_order.mitra_id,
      'Peringatan Zona Palembang',
      'Unit pada pesanan ' || target_order.code || ' terdeteksi keluar dari batas wilayah Palembang.',
      'warning',
      'order',
      target_order.id,
      'order'
    );
    insert into public.notifications (user_id, title, body, type, link_type, link_id, category)
    values (
      target_order.renter_id,
      'Anda keluar zona sewa Palembang',
      'Pesanan ' || target_order.code || ' melewati batas wilayah operasional Kota Palembang.',
      'warning',
      'order',
      target_order.id,
      'order'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists geofence_events_notify on public.geofence_events;
create trigger geofence_events_notify
after insert on public.geofence_events
for each row execute function public.notify_geofence_event();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'trip_locations'
    ) then
      alter publication supabase_realtime add table public.trip_locations;
    end if;
  end if;
end $$;

notify pgrst, 'reload schema';
