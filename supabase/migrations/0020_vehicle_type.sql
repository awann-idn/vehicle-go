-- Vehigo: explicit vehicle_type ('mobil' | 'motor') column (0020)
-- Jalankan setelah 0019.

alter table public.vehicles
  add column if not exists vehicle_type text not null default 'mobil'
  check (vehicle_type in ('mobil', 'motor'));

update public.vehicles
set vehicle_type = 'motor'
where seats <= 2 and vehicle_type = 'mobil';

create index if not exists vehicles_type_idx on public.vehicles (vehicle_type);

notify pgrst, 'reload schema';
