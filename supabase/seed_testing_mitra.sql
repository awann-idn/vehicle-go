-- Vehigo testing seed: satu mitra rental lengkap dengan 7 unit konvensional + 3 unit Mobil Listrik (EV)
-- serta titik SPKLU Palembang untuk testing.
--
-- Cara pakai:
-- 1. Buat satu user melalui Supabase Authentication > Users > Add user.
-- 2. Pastikan trigger profile membuat row public.profiles, lalu ubah
--    testing_mitra di bawah dengan UUID user tersebut.
-- 3. Jalankan migration 0001-0021 terlebih dahulu.
-- 4. Jalankan file ini di Supabase SQL Editor.
--
-- File ini idempotent: aman dijalankan ulang. Tidak menyimpan password atau
-- service-role key di repository.

do $$
declare
  -- UUID wajib berupa string SQL dengan tanda petik tunggal.
  testing_mitra uuid := 'e4ebc520-bc03-42aa-97e9-522187b44120';
begin
  if not exists (
    select 1
    from public.profiles
    where id = testing_mitra
      and role = 'mitra'
  ) then
    raise exception
      'Buat Auth user mitra terlebih dahulu, lalu ganti testing_mitra dengan UUID user tersebut';
  end if;

  update public.profiles
  set full_name = 'Andi Wijaya',
      phone = '081234567890',
      status = 'active',
      updated_at = now()
  where id = testing_mitra;

  insert into public.mitra_profiles (
    user_id,
    business_name,
    address,
    latitude,
    longitude,
    verification
  ) values (
    testing_mitra,
    'Sriwijaya Premium Mobility',
    'Jl. Jenderal Sudirman No. 88, Ilir Timur I, Palembang, Sumatera Selatan',
    -2.976073,
    104.775430,
    'verified'
  )
  on conflict (user_id) do update set
    business_name = excluded.business_name,
    address = excluded.address,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    verification = excluded.verification,
    updated_at = now();

  insert into public.mitra_payout_accounts (
    mitra_id,
    method,
    bank_name,
    account_number,
    account_holder
  )
  select testing_mitra, 'bank', 'BCA', '1234567890', 'Andi Wijaya'
  where not exists (
    select 1
    from public.mitra_payout_accounts
    where mitra_id = testing_mitra
      and method = 'bank'
      and account_number = '1234567890'
  );

  insert into public.vehicles (
    mitra_id,
    name,
    brand,
    year,
    plate,
    transmission,
    seats,
    price_per_day,
    status,
    location,
    description
  ) values
    (
      testing_mitra,
      'Toyota Avanza Veloz 2023',
      'Toyota',
      2023,
      'BG 7010 SM',
      'Matic',
      7,
      350000,
      'tersedia',
      'Palembang',
      'MPV keluarga dengan kabin lega, AC dingin, kamera parkir, dan cocok untuk perjalanan dalam kota maupun luar kota.'
    ),
    (
      testing_mitra,
      'Honda Brio Satya 2023',
      'Honda',
      2023,
      'BG 7011 SM',
      'Manual',
      5,
      275000,
      'tersedia',
      'Palembang',
      'City car irit dan lincah untuk kebutuhan harian, perjalanan bisnis, dan mobilitas dalam kota.'
    ),
    (
      testing_mitra,
      'Mitsubishi Xpander Ultimate 2022',
      'Mitsubishi',
      2022,
      'BG 7012 SM',
      'Matic',
      7,
      425000,
      'tersedia',
      'Palembang',
      'MPV nyaman tujuh penumpang dengan ground clearance tinggi dan ruang bagasi luas.'
    ),
    (
      testing_mitra,
      'Toyota Innova Reborn 2021',
      'Toyota',
      2021,
      'BG 7013 SM',
      'Matic',
      7,
      550000,
      'tersedia',
      'Palembang',
      'Kabin premium untuk keluarga dan perjalanan antarkota dengan captain seat dan bagasi lega.'
    ),
    (
      testing_mitra,
      'Toyota Fortuner VRZ 2020',
      'Toyota',
      2020,
      'BG 7014 SM',
      'Matic',
      7,
      850000,
      'tersedia',
      'Palembang',
      'SUV premium dengan kabin luas, performa kuat, dan cocok untuk perjalanan keluarga.'
    ),
    (
      testing_mitra,
      'Honda CR-V Turbo 2022',
      'Honda',
      2022,
      'BG 7015 SM',
      'Matic',
      5,
      800000,
      'tersedia',
      'Palembang',
      'SUV nyaman dengan mesin turbo, fitur keselamatan lengkap, dan interior modern.'
    ),
    (
      testing_mitra,
      'BMW 320i Sport 2021',
      'BMW',
      2021,
      'BG 7016 SM',
      'Matic',
      5,
      1250000,
      'tersedia',
      'Palembang',
      'Sedan premium untuk kebutuhan bisnis dan perjalanan khusus dengan pengalaman berkendara dinamis.'
    )
  on conflict (plate) do update set
    mitra_id = excluded.mitra_id,
    name = excluded.name,
    brand = excluded.brand,
    year = excluded.year,
    transmission = excluded.transmission,
    seats = excluded.seats,
    price_per_day = excluded.price_per_day,
    status = excluded.status,
    location = excluded.location,
    description = excluded.description,
    updated_at = now();

  -- Tambahan 3 unit Mobil Listrik (EV) untuk testing fitur EV pada akun dummy yang sama.
  insert into public.vehicles (
    mitra_id,
    name,
    brand,
    year,
    plate,
    transmission,
    seats,
    vehicle_type,
    price_per_day,
    status,
    location,
    description,
    powertrain,
    battery_capacity_kwh,
    battery_soc_percent,
    estimated_range_km,
    battery_updated_at,
    battery_source,
    luggage_capacity_liters,
    luggage_bags,
    charging_connectors,
    max_ac_kw,
    max_dc_kw,
    has_portable_charger,
    charging_buffer_hours,
    min_return_soc_percent,
    recharge_fee_per_kwh,
    ev_deposit_amount,
    charging_buffer_until
  ) values
    (
      testing_mitra,
      'Hyundai Ioniq 5 Signature 2024',
      'Hyundai',
      2024,
      'BG 7017 EV',
      'Matic',
      5,
      'mobil',
      1150000,
      'tersedia',
      'Palembang',
      'SUV listrik premium jarak jauh dengan dukungan fast charging DC CCS2 dan V2L, cocok untuk dalam kota maupun luar kota Palembang.',
      'ev',
      72.6,
      88,
      410,
      now(),
      'manual',
      527,
      4,
      array['AC Type 2', 'DC CCS2'],
      11.0,
      220.0,
      true,
      3,
      30,
      3500,
      250000,
      null
    ),
    (
      testing_mitra,
      'Wuling Air EV Long Range 2023',
      'Wuling',
      2023,
      'BG 7018 EV',
      'Matic',
      4,
      'mobil',
      450000,
      'tersedia',
      'Palembang',
      'City car listrik ringkas dan hemat energi untuk mobilitas harian di area Kota Palembang, dilengkapi kabel portable charger.',
      'ev',
      26.7,
      76,
      225,
      now(),
      'manual',
      200,
      2,
      array['AC Type 2'],
      6.6,
      null,
      true,
      2,
      25,
      3500,
      150000,
      null
    ),
    (
      testing_mitra,
      'BYD Atto 3 Extended Range 2024',
      'BYD',
      2024,
      'BG 7019 EV',
      'Matic',
      5,
      'mobil',
      850000,
      'charging',
      'Palembang',
      'Crossover listrik dengan Blade Battery dan kabin lapang. Unit uji dalam status sedang diisi daya (charging turnaround).',
      'ev',
      60.5,
      42,
      195,
      now(),
      'manual',
      440,
      3,
      array['AC Type 2', 'DC CCS2'],
      7.0,
      88.0,
      false,
      3,
      30,
      3500,
      200000,
      now() + interval '2 hours'
    )
  on conflict (plate) do update set
    mitra_id = excluded.mitra_id,
    name = excluded.name,
    brand = excluded.brand,
    year = excluded.year,
    transmission = excluded.transmission,
    seats = excluded.seats,
    vehicle_type = excluded.vehicle_type,
    price_per_day = excluded.price_per_day,
    status = excluded.status,
    location = excluded.location,
    description = excluded.description,
    powertrain = excluded.powertrain,
    battery_capacity_kwh = excluded.battery_capacity_kwh,
    battery_soc_percent = excluded.battery_soc_percent,
    estimated_range_km = excluded.estimated_range_km,
    battery_updated_at = excluded.battery_updated_at,
    battery_source = excluded.battery_source,
    luggage_capacity_liters = excluded.luggage_capacity_liters,
    luggage_bags = excluded.luggage_bags,
    charging_connectors = excluded.charging_connectors,
    max_ac_kw = excluded.max_ac_kw,
    max_dc_kw = excluded.max_dc_kw,
    has_portable_charger = excluded.has_portable_charger,
    charging_buffer_hours = excluded.charging_buffer_hours,
    min_return_soc_percent = excluded.min_return_soc_percent,
    recharge_fee_per_kwh = excluded.recharge_fee_per_kwh,
    ev_deposit_amount = excluded.ev_deposit_amount,
    charging_buffer_until = excluded.charging_buffer_until,
    updated_at = now();

  -- Titik SPKLU PLN Palembang untuk testing peta & panduan pengisian EV
  -- (koordinat perkiraan area alamat untuk visualisasi peta uji).
  insert into public.charging_stations (
    name,
    provider,
    address,
    city,
    latitude,
    longitude,
    connectors,
    max_power_kw,
    external_url,
    is_active
  ) values
    (
      'SPKLU PLN UID S2JB Kapten A. Rivai',
      'PLN SPKLU',
      'Jl. Kapten A. Rivai No. 37, Sungai Pangeran, Ilir Timur I, Palembang',
      'Palembang',
      -2.979400,
      104.749500,
      array['AC Type 2', 'DC CCS2', 'CHAdeMO'],
      60.0,
      'https://portal.pln.co.id/',
      true
    ),
    (
      'SPKLU PLN ULP Demang Lebar Daun',
      'PLN SPKLU',
      'Jl. Demang Lebar Daun No. 169b, Lorok Pakjo, Ilir Barat I, Palembang',
      'Palembang',
      -2.971800,
      104.728900,
      array['AC Type 2', 'DC CCS2'],
      50.0,
      'https://portal.pln.co.id/',
      true
    ),
    (
      'SPKLU Kantor Gubernur Sumatera Selatan',
      'PLN SPKLU',
      'Jl. Kapten A. Rivai No. 3, Sungai Pangeran, Ilir Timur I, Palembang',
      'Palembang',
      -2.976900,
      104.752100,
      array['AC Type 2', 'DC CCS2'],
      50.0,
      'https://portal.pln.co.id/',
      true
    ),
    (
      'SPKLU Transmart Palembang',
      'PLN SPKLU',
      'Jl. Radial, 26 Ilir, Bukit Kecil, Palembang',
      'Palembang',
      -2.982500,
      104.746600,
      array['AC Type 2', 'DC CCS2'],
      22.0,
      'https://portal.pln.co.id/',
      true
    ),
    (
      'SPKLU ULP Ampera Jakabaring',
      'PLN SPKLU',
      'Jl. Gubernur H. Bastari, 8 Ulu, Seberang Ulu I, Palembang',
      'Palembang',
      -3.014800,
      104.783900,
      array['AC Type 2', 'DC CCS2'],
      50.0,
      'https://portal.pln.co.id/',
      true
    )
  on conflict (name) do update set
    provider = excluded.provider,
    address = excluded.address,
    city = excluded.city,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    connectors = excluded.connectors,
    max_power_kw = excluded.max_power_kw,
    external_url = excluded.external_url,
    is_active = excluded.is_active,
    updated_at = now();

  -- Satu tanggal blokir untuk menguji kalender realtime tanpa mengganggu
  -- sebagian besar tanggal booking kendaraan.
  insert into public.vehicle_availability (vehicle_id, date, is_blocked)
  select v.id, current_date + 7, true
  from public.vehicles v
  where v.mitra_id = testing_mitra
  on conflict (vehicle_id, date) do update set is_blocked = excluded.is_blocked;
end $$;

select
  mp.business_name,
  p.full_name as mitra_name,
  count(v.id) as vehicle_count,
  count(v.id) filter (where v.powertrain = 'ev') as ev_vehicle_count
from public.mitra_profiles mp
join public.profiles p on p.id = mp.user_id
left join public.vehicles v on v.mitra_id = mp.user_id
where mp.business_name = 'Sriwijaya Premium Mobility'
group by mp.business_name, p.full_name;
