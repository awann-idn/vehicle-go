import { supabase } from '../lib/supabase';
import { Database } from '../lib/database.types';
import { Vehicle, VehicleStatus } from './types';

type DbVehicle = Database['public']['Tables']['vehicles']['Row'];

function mapDbToVehicle(v: DbVehicle, mitraName = ''): Vehicle {
  const statusMap: Record<string, VehicleStatus> = {
    tersedia: 'Tersedia',
    disewa: 'Disewa',
    charging: 'Charging',
    maintenance: 'Maintenance',
  };

  return {
    id: v.id,
    name: v.name,
    brand: v.brand || 'Umum',
    year: v.year || 2023,
    plate: v.plate,
    pricePerDay: Number(v.price_per_day),
    status: statusMap[v.status] || 'Tersedia',
    transmission: (v.transmission as 'Manual' | 'Matic') || 'Matic',
    seats: v.seats,
    vehicleType: v.vehicle_type === 'motor' || (!v.vehicle_type && v.seats <= 2) ? 'Motor' : 'Mobil',
    powertrain: (v.powertrain as 'ice' | 'ev' | 'hybrid') || 'ice',
    batteryCapacityKwh: v.battery_capacity_kwh != null ? Number(v.battery_capacity_kwh) : null,
    batterySocPercent: v.battery_soc_percent != null ? Number(v.battery_soc_percent) : null,
    estimatedRangeKm: v.estimated_range_km != null ? Number(v.estimated_range_km) : null,
    batteryUpdatedAt: v.battery_updated_at ?? null,
    batterySource: (v.battery_source as 'manual' | 'telematics') || 'manual',
    luggageCapacityLiters: v.luggage_capacity_liters != null ? Number(v.luggage_capacity_liters) : null,
    luggageBags: v.luggage_bags != null ? Number(v.luggage_bags) : null,
    chargingConnectors: Array.isArray(v.charging_connectors) ? v.charging_connectors : [],
    maxAcKw: v.max_ac_kw != null ? Number(v.max_ac_kw) : null,
    maxDcKw: v.max_dc_kw != null ? Number(v.max_dc_kw) : null,
    hasPortableCharger: Boolean(v.has_portable_charger),
    chargingBufferHours: v.charging_buffer_hours != null ? Number(v.charging_buffer_hours) : 2,
    minReturnSocPercent: v.min_return_soc_percent != null ? Number(v.min_return_soc_percent) : 30,
    rechargeFeePerKwh: v.recharge_fee_per_kwh != null ? Number(v.recharge_fee_per_kwh) : 3500,
    evDepositAmount: v.ev_deposit_amount != null ? Number(v.ev_deposit_amount) : 0,
    chargingBufferUntil: v.charging_buffer_until ?? null,
    rating: 0,
    mitra: mitraName,
    location: v.location || '',
    tint: '#DFE7F5',
    mitraId: v.mitra_id,
    description: v.description,
  };
}

export async function fetchVehicles(mitraId?: string): Promise<Vehicle[]> {
  try {
    let query = supabase
      .from('vehicles')
      .select('*')
      .order('created_at', { ascending: false });

    if (mitraId) {
      query = query.eq('mitra_id', mitraId);
    } else {
      // Catalog renter menampilkan unit yang tersedia serta EV yang sedang dalam siklus charging (untuk pemesanan jadwal berikutnya).
      query = query.in('status', ['tersedia', 'charging']);
    }

    const { data, error } = await query;

    if (error) throw new Error(error.message);
    if (!data) return [];

    const vehicles = data as DbVehicle[];
    const mitraIds = [...new Set(vehicles.map((vehicle) => vehicle.mitra_id))];
    const { data: mitras, error: mitraError } = mitraIds.length
      ? await supabase
          .from('mitra_profiles')
          .select('user_id, business_name')
          .in('user_id', mitraIds)
      : { data: [], error: null };

    if (mitraError) throw new Error(mitraError.message);
    const mitraNames = new Map(
      (mitras ?? []).map((mitra) => [mitra.user_id, mitra.business_name])
    );

    const vehicleIds = vehicles.map((vehicle) => vehicle.id);
    const { data: reviews, error: reviewError } = vehicleIds.length
      ? await supabase
          .from('reviews')
          .select('target_id, rating')
          .eq('target_type', 'vehicle')
          .in('target_id', vehicleIds)
      : { data: [], error: null };
    if (reviewError) throw new Error(reviewError.message);

    const ratings = new Map<string, { total: number; count: number }>();
    (reviews ?? []).forEach((review) => {
      const current = ratings.get(review.target_id) ?? { total: 0, count: 0 };
      ratings.set(review.target_id, { total: current.total + review.rating, count: current.count + 1 });
    });

    const { data: photoRows } = vehicleIds.length
      ? await (supabase as any)
          .from('vehicle_photos')
          .select('vehicle_id, angle, storage_path')
          .in('vehicle_id', vehicleIds)
          .order('created_at', { ascending: true })
      : { data: [] };

    const photoCountMap = new Map<string, number>();
    const primaryPathMap = new Map<string, string>();
    ((photoRows ?? []) as { vehicle_id: string; angle: string; storage_path: string }[]).forEach((row) => {
      photoCountMap.set(row.vehicle_id, (photoCountMap.get(row.vehicle_id) ?? 0) + 1);
      if (!primaryPathMap.has(row.vehicle_id) || row.angle === 'Sisi depan') {
        primaryPathMap.set(row.vehicle_id, row.storage_path);
      }
    });

    const signedEntries = await Promise.all(
      Array.from(primaryPathMap.entries()).map(async ([vehicleId, path]) => {
        const { data: signed } = await supabase.storage
          .from('vehicle-photos')
          .createSignedUrl(path, 3600);
        return [vehicleId, signed?.signedUrl ?? null] as const;
      })
    );
    const signedUrlMap = new Map<string, string | null>(signedEntries);

    return vehicles.map((vehicle) => {
      const mapped = mapDbToVehicle(vehicle, mitraNames.get(vehicle.mitra_id) ?? '');
      const aggregate = ratings.get(vehicle.id);
      return {
        ...mapped,
        rating: aggregate ? aggregate.total / aggregate.count : 0,
        photoUrl: signedUrlMap.get(vehicle.id) ?? null,
        has360Photos: (photoCountMap.get(vehicle.id) ?? 0) >= 4,
      };
    });
  } catch (error) {
    throw error instanceof Error ? error : new Error('Gagal memuat kendaraan');
  }
}

export async function fetchVehicleById(id: string): Promise<Vehicle | null> {
  try {
    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    const [mitraResult, reviewsResult] = await Promise.all([
      supabase
        .from('mitra_profiles')
        .select('business_name')
        .eq('user_id', data.mitra_id)
        .maybeSingle(),
      supabase
        .from('reviews')
        .select('rating')
        .eq('target_type', 'vehicle')
        .eq('target_id', data.id),
    ]);
    if (mitraResult.error) throw new Error(mitraResult.error.message);
    if (reviewsResult.error) throw new Error(reviewsResult.error.message);

    const vehicle = mapDbToVehicle(data as DbVehicle, mitraResult.data?.business_name ?? '');
    const reviewRows = reviewsResult.data ?? [];
    return {
      ...vehicle,
      rating: reviewRows.length
        ? reviewRows.reduce((sum, review) => sum + review.rating, 0) / reviewRows.length
        : 0,
    };
  } catch (error) {
    throw error instanceof Error ? error : new Error('Gagal memuat kendaraan');
  }
}

export type EvWriteFields = {
  powertrain?: 'ice' | 'ev' | 'hybrid';
  battery_capacity_kwh?: number | null;
  battery_soc_percent?: number | null;
  estimated_range_km?: number | null;
  battery_updated_at?: string | null;
  battery_source?: 'manual' | 'telematics';
  luggage_capacity_liters?: number | null;
  luggage_bags?: number | null;
  charging_connectors?: string[];
  max_ac_kw?: number | null;
  max_dc_kw?: number | null;
  has_portable_charger?: boolean;
  charging_buffer_hours?: number;
  min_return_soc_percent?: number;
  recharge_fee_per_kwh?: number;
  ev_deposit_amount?: number;
};

function buildEvPayload(payload: EvWriteFields): Record<string, unknown> {
  if (payload.powertrain !== 'ev') return {};
  return {
    powertrain: 'ev',
    battery_capacity_kwh: payload.battery_capacity_kwh ?? null,
    battery_soc_percent: payload.battery_soc_percent ?? null,
    estimated_range_km: payload.estimated_range_km ?? null,
    battery_updated_at: payload.battery_updated_at ?? new Date().toISOString(),
    battery_source: payload.battery_source ?? 'manual',
    luggage_capacity_liters: payload.luggage_capacity_liters ?? null,
    luggage_bags: payload.luggage_bags ?? null,
    charging_connectors: payload.charging_connectors ?? ['AC Type 2'],
    max_ac_kw: payload.max_ac_kw ?? null,
    max_dc_kw: payload.max_dc_kw ?? null,
    has_portable_charger: Boolean(payload.has_portable_charger),
    charging_buffer_hours: payload.charging_buffer_hours ?? 2,
    min_return_soc_percent: payload.min_return_soc_percent ?? 30,
    recharge_fee_per_kwh: payload.recharge_fee_per_kwh ?? 3500,
    ev_deposit_amount: payload.ev_deposit_amount ?? 0,
  };
}

export async function createVehicle(
  payload: {
    mitra_id: string;
    name: string;
    brand?: string;
    year?: number;
    plate: string;
    transmission: string;
    seats?: number;
    vehicle_type?: 'mobil' | 'motor';
    price_per_day: number;
    location?: string;
    description?: string;
  } & EvWriteFields
) {
  const {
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
    ...basePayload
  } = payload;

  const evFields = buildEvPayload({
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
  });

  const { data, error } = await supabase
    .from('vehicles')
    .insert([
      {
        ...basePayload,
        ...evFields,
        status: 'tersedia',
        seats: payload.seats || (payload.vehicle_type === 'motor' ? 2 : 5),
        vehicle_type: payload.vehicle_type ?? 'mobil',
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function updateVehicle(
  id: string,
  payload: {
    name: string;
    plate: string;
    year?: number;
    price_per_day: number;
    transmission: string;
    seats?: number;
    vehicle_type?: 'mobil' | 'motor';
    location?: string;
    description?: string;
  } & EvWriteFields
) {
  const {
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
    ...basePayload
  } = payload;

  const evFields =
    powertrain === 'ev'
      ? buildEvPayload({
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
        })
      : powertrain === 'ice'
        ? { powertrain: 'ice' }
        : {};

  const { data, error } = await supabase
    .from('vehicles')
    .update({ ...basePayload, ...evFields })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateVehicleStatus(
  id: string,
  status: 'tersedia' | 'disewa' | 'charging' | 'maintenance'
) {
  const patch: Record<string, unknown> = { status };
  if (status === 'tersedia') {
    patch.charging_buffer_until = null;
  }
  const { data, error } = await supabase
    .from('vehicles')
    .update(patch)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function updateVehicleBatteryStatus(
  id: string,
  payload: {
    battery_soc_percent: number;
    estimated_range_km: number;
    status?: 'tersedia' | 'charging';
  }
) {
  const patch: Record<string, unknown> = {
    battery_soc_percent: payload.battery_soc_percent,
    estimated_range_km: payload.estimated_range_km,
    battery_updated_at: new Date().toISOString(),
  };
  if (payload.status) {
    patch.status = payload.status;
    if (payload.status === 'tersedia') {
      patch.charging_buffer_until = null;
    }
  }
  const { data, error } = await supabase
    .from('vehicles')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export function subscribeToVehicles(onUpdate: () => void) {
  const channelId = `vehicles_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const channel = supabase
    .channel(channelId)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'vehicles' },
      () => onUpdate()
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export async function saveVehiclePhoto(payload: {
  vehicleId: string;
  ownerId: string;
  angle: string;
  storagePath: string;
}) {
  const { data, error } = await supabase.from('vehicle_photos').upsert(
    {
      vehicle_id: payload.vehicleId,
      owner_id: payload.ownerId,
      angle: payload.angle,
      storage_path: payload.storagePath,
    },
    { onConflict: 'vehicle_id,angle' }
  ).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchVehiclePhotos(vehicleId: string) {
  const { data, error } = await (supabase as any)
    .from('vehicle_photos')
    .select('id, angle, storage_path')
    .eq('vehicle_id', vehicleId)
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  return Promise.all(rows.map(async (row: any) => {
    const { data: signed } = await supabase.storage
      .from('vehicle-photos')
      .createSignedUrl(row.storage_path, 3600);
    return { id: row.id, angle: row.angle, url: signed?.signedUrl ?? null };
  }));
}
