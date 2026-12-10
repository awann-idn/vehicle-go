-- Vehigo: additive Electric Vehicle (EV) support, charging turnaround, and SPKLU directory (0021)
-- Jalankan setelah 0020_vehicle_type.sql.
-- Dirancang murni sebagai penambahan fitur (additive): seluruh armada BBM/konvensional
-- otomatis memakai powertrain = 'ice' tanpa mengubah alur existing.

-- 1. Tambah status operasional 'charging' (Sedang Diisi Daya) ke enum vehicle_status.
alter type public.vehicle_status add value if not exists 'charging';

-- 2. Atribut EV tambahan pada tabel vehicles (nullable / default aman untuk armada ICE).
alter table public.vehicles
  add column if not exists powertrain text not null default 'ice'
    check (powertrain in ('ice', 'ev', 'hybrid')),
  add column if not exists battery_capacity_kwh numeric(6, 2)
    check (battery_capacity_kwh is null or battery_capacity_kwh > 0),
  add column if not exists battery_soc_percent integer
    check (battery_soc_percent is null or (battery_soc_percent >= 0 and battery_soc_percent <= 100)),
  add column if not exists estimated_range_km integer
    check (estimated_range_km is null or estimated_range_km >= 0),
  add column if not exists battery_updated_at timestamptz,
  add column if not exists battery_source text not null default 'manual'
    check (battery_source in ('manual', 'telematics')),
  add column if not exists luggage_capacity_liters integer
    check (luggage_capacity_liters is null or luggage_capacity_liters >= 0),
  add column if not exists luggage_bags integer
    check (luggage_bags is null or luggage_bags >= 0),
  add column if not exists charging_connectors text[] not null default '{}',
  add column if not exists max_ac_kw numeric(5, 2)
    check (max_ac_kw is null or max_ac_kw > 0),
  add column if not exists max_dc_kw numeric(6, 2)
    check (max_dc_kw is null or max_dc_kw > 0),
  add column if not exists has_portable_charger boolean not null default false,
  add column if not exists charging_buffer_hours integer not null default 2
    check (charging_buffer_hours >= 0),
  add column if not exists min_return_soc_percent integer not null default 30
    check (min_return_soc_percent >= 0 and min_return_soc_percent <= 100),
  add column if not exists recharge_fee_per_kwh numeric(10, 2) not null default 3500
    check (recharge_fee_per_kwh >= 0),
  add column if not exists ev_deposit_amount numeric(12, 2) not null default 0
    check (ev_deposit_amount >= 0),
  add column if not exists charging_buffer_until timestamptz;

create index if not exists vehicles_powertrain_idx on public.vehicles (powertrain);

-- 3. Atribut pelacakan jarak, deposit/settlement baterai EV, dan buffer charging pada orders.
alter table public.orders
  add column if not exists estimated_trip_distance_km integer
    check (estimated_trip_distance_km is null or estimated_trip_distance_km >= 0),
  add column if not exists range_warning_acknowledged boolean not null default false,
  add column if not exists required_return_soc_percent integer
    check (required_return_soc_percent is null or (required_return_soc_percent >= 0 and required_return_soc_percent <= 100)),
  add column if not exists start_soc_percent integer
    check (start_soc_percent is null or (start_soc_percent >= 0 and start_soc_percent <= 100)),
  add column if not exists end_soc_percent integer
    check (end_soc_percent is null or (end_soc_percent >= 0 and end_soc_percent <= 100)),
  add column if not exists battery_recharge_fee numeric(12, 2) not null default 0
    check (battery_recharge_fee >= 0),
  add column if not exists charging_buffer_until timestamptz;

-- 4. Kolom pengecekan baterai & portable charger pada tabel inspections.
alter table public.inspections
  add column if not exists measured_soc_percent integer
    check (measured_soc_percent is null or (measured_soc_percent >= 0 and measured_soc_percent <= 100)),
  add column if not exists portable_charger_present boolean;

-- 5. Direktori titik SPKLU untuk peta / fase lanjutan.
create table if not exists public.charging_stations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  provider text not null default 'PLN SPKLU',
  address text not null,
  city text not null default 'Palembang',
  latitude double precision not null,
  longitude double precision not null,
  connectors text[] not null default '{}',
  max_power_kw numeric(6, 2),
  external_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists charging_stations_active_idx
  on public.charging_stations (is_active, city);

drop trigger if exists set_updated_at on public.charging_stations;
create trigger set_updated_at
before update on public.charging_stations
for each row execute function public.set_updated_at();

alter table public.charging_stations enable row level security;

drop policy if exists charging_stations_select_all on public.charging_stations;
create policy charging_stations_select_all on public.charging_stations
  for select to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists charging_stations_admin_write on public.charging_stations;
create policy charging_stations_admin_write on public.charging_stations
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Perbarui create_order_atomic secara backward-compatible (parameter baru punya default).
drop function if exists public.create_order_atomic(uuid, date, date, text, text, numeric);
drop function if exists public.create_order_atomic(uuid, date, date, text, text, numeric, integer, boolean);

create or replace function public.create_order_atomic(
  p_vehicle_id uuid,
  p_start_date date,
  p_end_date date,
  p_payment_method text default null,
  p_notes text default null,
  p_extra_fee numeric default 0,
  p_estimated_trip_distance_km integer default null,
  p_range_warning_acknowledged boolean default false
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vehicle public.vehicles;
  v_days integer;
  v_order public.orders;
  v_renter uuid := auth.uid();
  v_fee numeric := coalesce(p_extra_fee, 0);
  v_deposit numeric := 0;
  v_is_ev boolean := false;
  v_buffer_until timestamptz := null;
begin
  if v_renter is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_vehicle_id is null then raise exception 'VEHICLE_ID_REQUIRED'; end if;
  if p_start_date is null or p_end_date is null then raise exception 'INVALID_DATE_RANGE'; end if;
  if p_start_date < current_date then raise exception 'INVALID_DATE_RANGE'; end if;
  if p_end_date < p_start_date then raise exception 'INVALID_DATE_RANGE'; end if;
  if v_fee < 0 then raise exception 'INVALID_EXTRA_FEE'; end if;
  if p_estimated_trip_distance_km is not null and p_estimated_trip_distance_km < 0 then
    raise exception 'INVALID_TRIP_DISTANCE';
  end if;

  select * into v_vehicle
  from public.vehicles
  where id = p_vehicle_id
  for update;
  if not found then raise exception 'VEHICLE_NOT_FOUND'; end if;

  v_is_ev := (v_vehicle.powertrain = 'ev');

  if v_vehicle.status::text = 'charging' then
    if not v_is_ev then
      raise exception 'VEHICLE_NOT_AVAILABLE';
    end if;
    -- Untuk unit EV yang sedang charging, sewa hari ini ditolak jika buffer pengisian belum selesai.
    if p_start_date <= coalesce(v_vehicle.charging_buffer_until::date, current_date) then
      raise exception 'VEHICLE_CHARGING_BUFFER_CONFLICT';
    end if;
  elsif v_vehicle.status <> 'tersedia' then
    raise exception 'VEHICLE_NOT_AVAILABLE';
  end if;

  if exists (
    select 1 from public.vehicle_availability va
    where va.vehicle_id = p_vehicle_id and va.is_blocked
      and va.date between p_start_date and p_end_date
  ) or exists (
    select 1 from public.orders o
    where o.vehicle_id = p_vehicle_id
      and o.status <> 'dibatalkan'
      and o.start_date <= p_end_date and o.end_date >= p_start_date
  ) then
    raise exception 'VEHICLE_DATE_CONFLICT';
  end if;

  -- Cek bentrok turnaround charging dari pesanan EV sebelumnya jika buffer melewati pergantian hari.
  if v_is_ev and exists (
    select 1 from public.orders o
    where o.vehicle_id = p_vehicle_id
      and o.status <> 'dibatalkan'
      and o.charging_buffer_until is not null
      and p_start_date > o.end_date
      and p_start_date <= (o.charging_buffer_until::date)
      and now() < o.charging_buffer_until
  ) then
    raise exception 'VEHICLE_CHARGING_BUFFER_CONFLICT';
  end if;

  v_days := greatest(1, p_end_date - p_start_date);
  if v_is_ev then
    v_deposit := greatest(0, coalesce(v_vehicle.ev_deposit_amount, 0));
    v_buffer_until := p_end_date::timestamp + interval '18 hours' + make_interval(hours => greatest(0, coalesce(v_vehicle.charging_buffer_hours, 2)));
  end if;

  insert into public.orders (
    renter_id,
    mitra_id,
    vehicle_id,
    start_date,
    end_date,
    days,
    daily_price,
    subtotal,
    deposit,
    total,
    payment_method,
    notes,
    status,
    estimated_trip_distance_km,
    range_warning_acknowledged,
    required_return_soc_percent,
    start_soc_percent,
    charging_buffer_until
  ) values (
    v_renter,
    v_vehicle.mitra_id,
    v_vehicle.id,
    p_start_date,
    p_end_date,
    v_days,
    v_vehicle.price_per_day,
    v_vehicle.price_per_day * v_days,
    v_deposit,
    v_vehicle.price_per_day * v_days + v_fee + v_deposit,
    p_payment_method,
    p_notes,
    'belum_bayar',
    p_estimated_trip_distance_km,
    coalesce(p_range_warning_acknowledged, false),
    case when v_is_ev then v_vehicle.min_return_soc_percent else null end,
    case when v_is_ev then v_vehicle.battery_soc_percent else null end,
    v_buffer_until
  ) returning * into v_order;

  insert into public.order_status_history(order_id, status, actor_id)
  values (v_order.id, v_order.status, v_renter);
  return v_order;
end;
$$;

revoke all on function public.create_order_atomic(uuid, date, date, text, text, numeric, integer, boolean) from public;
revoke all on function public.create_order_atomic(uuid, date, date, text, text, numeric, integer, boolean) from anon;
grant execute on function public.create_order_atomic(uuid, date, date, text, text, numeric, integer, boolean) to authenticated;

-- 7. RPC pencatatan pengembalian baterai EV & estimasi biaya recharge.
create or replace function public.record_ev_return_settlement(
  p_order_id uuid,
  p_end_soc_percent integer,
  p_portable_charger_present boolean default true
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_vehicle public.vehicles;
  v_required_soc integer;
  v_missing_pct integer;
  v_missing_kwh numeric;
  v_recharge_fee numeric := 0;
  v_new_range integer;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if p_end_soc_percent is null or p_end_soc_percent < 0 or p_end_soc_percent > 100 then
    raise exception 'INVALID_SOC_PERCENT';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;
  if not found then
    raise exception 'Order tidak ditemukan';
  end if;

  if not (
    public.is_admin()
    or v_order.renter_id = auth.uid()
    or v_order.mitra_id = auth.uid()
  ) then
    raise exception 'Akses ditolak';
  end if;

  select * into v_vehicle
  from public.vehicles
  where id = v_order.vehicle_id
  for update;

  if v_vehicle.powertrain = 'ev' then
    v_required_soc := coalesce(v_order.required_return_soc_percent, v_vehicle.min_return_soc_percent, 30);
    v_missing_pct := greatest(0, v_required_soc - p_end_soc_percent);
    if v_missing_pct > 0 and coalesce(v_vehicle.battery_capacity_kwh, 0) > 0 then
      v_missing_kwh := (v_missing_pct::numeric / 100.0) * v_vehicle.battery_capacity_kwh;
      v_recharge_fee := round(v_missing_kwh * coalesce(v_vehicle.recharge_fee_per_kwh, 0));
    end if;

    if v_vehicle.battery_soc_percent is not null and v_vehicle.battery_soc_percent > 0 and v_vehicle.estimated_range_km is not null then
      v_new_range := greatest(0, round((v_vehicle.estimated_range_km::numeric / v_vehicle.battery_soc_percent::numeric) * p_end_soc_percent));
    else
      v_new_range := v_vehicle.estimated_range_km;
    end if;

    update public.vehicles
    set battery_soc_percent = p_end_soc_percent,
        estimated_range_km = v_new_range,
        battery_updated_at = now(),
        updated_at = now()
    where id = v_vehicle.id;
  end if;

  update public.orders
  set end_soc_percent = p_end_soc_percent,
      battery_recharge_fee = v_recharge_fee,
      updated_at = now()
  where id = p_order_id
  returning * into v_order;

  update public.inspections
  set measured_soc_percent = p_end_soc_percent,
      portable_charger_present = coalesce(p_portable_charger_present, portable_charger_present)
  where order_id = p_order_id;

  return v_order;
end;
$$;

revoke all on function public.record_ev_return_settlement(uuid, integer, boolean) from public;
revoke all on function public.record_ev_return_settlement(uuid, integer, boolean) from anon;
grant execute on function public.record_ev_return_settlement(uuid, integer, boolean) to authenticated;

-- 8. Perbarui trigger sync_vehicle_order_status agar mendukung transisi EV ke 'charging' setelah selesai sewa.
create or replace function public.sync_vehicle_order_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vehicle public.vehicles;
  v_soc integer;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  select * into v_vehicle from public.vehicles where id = new.vehicle_id;
  if not found then
    return new;
  end if;

  if new.status = 'berlangsung' then
    update public.vehicles set status = 'disewa' where id = new.vehicle_id;
  elsif new.status in ('selesai', 'denda') then
    v_soc := coalesce(new.end_soc_percent, v_vehicle.battery_soc_percent);
    if v_vehicle.powertrain = 'ev'
       and (coalesce(v_vehicle.charging_buffer_hours, 0) > 0 or (v_soc is not null and v_soc < 80)) then
      update public.vehicles
      set status = 'charging'::public.vehicle_status,
          charging_buffer_until = now() + make_interval(hours => greatest(1, coalesce(v_vehicle.charging_buffer_hours, 2)))
      where id = new.vehicle_id and status = 'disewa';
    else
      update public.vehicles
      set status = 'tersedia'
      where id = new.vehicle_id and status = 'disewa';
    end if;
  elsif new.status = 'dibatalkan' then
    update public.vehicles
    set status = 'tersedia'
    where id = new.vehicle_id and status = 'disewa';
  end if;

  return new;
end;
$$;

notify pgrst, 'reload schema';
