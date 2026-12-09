import { supabase } from '../lib/supabase';
import { getPalembangZoneStatus } from '../lib/geofence';

export type TripLocation = {
  orderId: string;
  orderCode: string;
  vehicleId: string;
  vehicleName: string;
  plate: string;
  renterId: string;
  renterName: string;
  mitraId: string;
  latitude: number;
  longitude: number;
  heading: number | null;
  speed: number | null;
  isInsideGeofence: boolean;
  zoneName: string;
  updatedAt: string;
  isStale: boolean;
};

const STALE_THRESHOLD_MS = 10 * 60 * 1000;

function isLocationStale(updatedAt: string): boolean {
  const ts = new Date(updatedAt).getTime();
  if (!Number.isFinite(ts)) return false;
  return Date.now() - ts > STALE_THRESHOLD_MS;
}

export async function upsertTripLocation(payload: {
  orderId: string;
  vehicleId: string;
  renterId: string;
  mitraId: string;
  latitude: number;
  longitude: number;
  heading?: number | null;
  speed?: number | null;
  previousInside?: boolean | null;
}): Promise<{ isInsideGeofence: boolean }> {
  const zone = getPalembangZoneStatus(payload.latitude, payload.longitude);

  const { error } = await supabase.from('trip_locations').upsert(
    {
      order_id: payload.orderId,
      vehicle_id: payload.vehicleId,
      renter_id: payload.renterId,
      mitra_id: payload.mitraId,
      latitude: payload.latitude,
      longitude: payload.longitude,
      heading: payload.heading ?? null,
      speed: payload.speed ?? null,
      is_inside_geofence: zone.inside,
      zone_name: 'Palembang',
    },
    { onConflict: 'order_id' }
  );

  if (error) throw new Error(error.message);

  const transitioned =
    payload.previousInside !== undefined &&
    payload.previousInside !== null &&
    payload.previousInside !== zone.inside;
  const initialOutside =
    (payload.previousInside === undefined || payload.previousInside === null) &&
    !zone.inside;

  if (transitioned || initialOutside) {
    await supabase.from('geofence_events').insert({
      order_id: payload.orderId,
      event_type: zone.inside ? 'enter_zone' : 'exit_zone',
      latitude: payload.latitude,
      longitude: payload.longitude,
    });
  }

  return { isInsideGeofence: zone.inside };
}

export async function fetchMyTripLocation(orderId: string): Promise<TripLocation | null> {
  const { data, error } = await supabase
    .from('trip_locations')
    .select('*')
    .eq('order_id', orderId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const [orderRes, vehicleRes] = await Promise.all([
    supabase.from('orders').select('code').eq('id', data.order_id).maybeSingle(),
    supabase.from('vehicles').select('name, plate').eq('id', data.vehicle_id).maybeSingle(),
  ]);

  return {
    orderId: data.order_id,
    orderCode: orderRes.data?.code ?? '#ORDER',
    vehicleId: data.vehicle_id,
    vehicleName: vehicleRes.data?.name ?? 'Kendaraan Sewa',
    plate: vehicleRes.data?.plate ?? '-',
    renterId: data.renter_id,
    renterName: 'Anda',
    mitraId: data.mitra_id,
    latitude: data.latitude,
    longitude: data.longitude,
    heading: data.heading,
    speed: data.speed,
    isInsideGeofence: data.is_inside_geofence,
    zoneName: data.zone_name,
    updatedAt: data.updated_at,
    isStale: isLocationStale(data.updated_at),
  };
}

export async function fetchMitraFleetLocations(mitraId: string): Promise<TripLocation[]> {
  const { data: activeOrders, error: orderError } = await supabase
    .from('orders')
    .select('id, code, renter_id, vehicle_id')
    .eq('mitra_id', mitraId)
    .eq('status', 'berlangsung');

  if (orderError) throw new Error(orderError.message);
  if (!activeOrders || activeOrders.length === 0) return [];

  const orderIds = activeOrders.map((o) => o.id);
  const renterIds = [...new Set(activeOrders.map((o) => o.renter_id))];
  const vehicleIds = [...new Set(activeOrders.map((o) => o.vehicle_id))];

  const [locRes, profileRes, vehicleRes] = await Promise.all([
    supabase.from('trip_locations').select('*').in('order_id', orderIds),
    supabase.from('profile_directory').select('id, full_name').in('id', renterIds),
    supabase.from('vehicles').select('id, name, plate').in('id', vehicleIds),
  ]);

  if (locRes.error) throw new Error(locRes.error.message);

  const orderMap = new Map(activeOrders.map((o) => [o.id, o]));
  const nameMap = new Map((profileRes.data ?? []).map((p) => [p.id, p.full_name]));
  const vehicleMap = new Map((vehicleRes.data ?? []).map((v) => [v.id, v]));

  return (locRes.data ?? []).map((row) => {
    const order = orderMap.get(row.order_id);
    const vehicle = vehicleMap.get(row.vehicle_id);
    return {
      orderId: row.order_id,
      orderCode: order?.code ?? '#ORDER',
      vehicleId: row.vehicle_id,
      vehicleName: vehicle?.name ?? 'Unit Armada',
      plate: vehicle?.plate ?? '-',
      renterId: row.renter_id,
      renterName: nameMap.get(row.renter_id) || 'Penyewa',
      mitraId: row.mitra_id,
      latitude: row.latitude,
      longitude: row.longitude,
      heading: row.heading,
      speed: row.speed,
      isInsideGeofence: row.is_inside_geofence,
      zoneName: row.zone_name,
      updatedAt: row.updated_at,
      isStale: isLocationStale(row.updated_at),
    };
  });
}

export function subscribeToTripLocations(
  filterColumn: 'renter_id' | 'mitra_id',
  userId: string,
  onChange: () => void
) {
  const channel = supabase
    .channel(`trip_locations:${filterColumn}:${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'trip_locations',
        filter: `${filterColumn}=eq.${userId}`,
      },
      onChange
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
