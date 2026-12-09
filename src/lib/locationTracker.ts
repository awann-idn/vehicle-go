import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { upsertTripLocation } from '../api/tracking';
import { getPalembangZoneStatus, PALEMBANG_GEOFENCE_REGION } from './geofence';

export const TRIP_LOCATION_TASK = 'vehigo-trip-location-task';
export const TRIP_GEOFENCE_TASK = 'vehigo-trip-geofence-task';
const ACTIVE_TRIPS_STORAGE_KEY = 'vehigo_active_trips_meta';

export type ActiveTripMeta = {
  orderId: string;
  vehicleId: string;
  renterId: string;
  mitraId: string;
  lastInside?: boolean | null;
};

let foregroundSubscription: Location.LocationSubscription | null = null;

async function readActiveTripsMeta(): Promise<ActiveTripMeta[]> {
  if (Platform.OS === 'web') return [];
  try {
    const raw = await SecureStore.getItemAsync(ACTIVE_TRIPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ActiveTripMeta[]) : [];
  } catch {
    return [];
  }
}

async function writeActiveTripsMeta(metas: ActiveTripMeta[]): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (metas.length === 0) {
      await SecureStore.deleteItemAsync(ACTIVE_TRIPS_STORAGE_KEY);
    } else {
      await SecureStore.setItemAsync(ACTIVE_TRIPS_STORAGE_KEY, JSON.stringify(metas));
    }
  } catch {
    // Abaikan error penyimpanan sementara.
  }
}

async function pushCoordinate(
  coords: { latitude: number; longitude: number; heading?: number | null; speed?: number | null },
  metasOverride?: ActiveTripMeta[]
): Promise<void> {
  const metas = metasOverride ?? (await readActiveTripsMeta());
  if (metas.length === 0) return;

  let changed = false;
  const updatedMetas = await Promise.all(
    metas.map(async (meta) => {
      try {
        const result = await upsertTripLocation({
          orderId: meta.orderId,
          vehicleId: meta.vehicleId,
          renterId: meta.renterId,
          mitraId: meta.mitraId,
          latitude: coords.latitude,
          longitude: coords.longitude,
          heading: coords.heading ?? null,
          speed: coords.speed ?? null,
          previousInside: meta.lastInside ?? null,
        });
        if (meta.lastInside !== result.isInsideGeofence) {
          changed = true;
          return { ...meta, lastInside: result.isInsideGeofence };
        }
      } catch {
        // Jaringan atau RLS menolak update; coba lagi pada tick berikutnya.
      }
      return meta;
    })
  );

  if (changed) {
    await writeActiveTripsMeta(updatedMetas);
  }
}

if (Platform.OS !== 'web') {
  if (!TaskManager.isTaskDefined(TRIP_LOCATION_TASK)) {
    TaskManager.defineTask(TRIP_LOCATION_TASK, async ({ data, error }) => {
      if (error || !data) return;
      const payload = data as { locations?: Location.LocationObject[] };
      const latest = payload.locations?.[payload.locations.length - 1];
      if (!latest) return;
      await pushCoordinate(latest.coords);
    });
  }

  if (!TaskManager.isTaskDefined(TRIP_GEOFENCE_TASK)) {
    TaskManager.defineTask(TRIP_GEOFENCE_TASK, async ({ data, error }) => {
      if (error || !data) return;
      const payload = data as { eventType?: Location.GeofencingEventType };
      if (!payload.eventType) return;
      try {
        const current =
          (await Location.getLastKnownPositionAsync()) ??
          (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
        if (current) {
          await pushCoordinate(current.coords);
        }
      } catch {
        // Abaikan jika lokasi tidak tersedia saat transisi background.
      }
    });
  }
}

export async function pingCurrentTripLocation(meta: ActiveTripMeta): Promise<{
  latitude: number;
  longitude: number;
  isInsideGeofence: boolean;
} | null> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return null;

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const existing = await readActiveTripsMeta();
  const existingItem = existing.find((item) => item.orderId === meta.orderId);
  const mergedMeta: ActiveTripMeta = {
    ...meta,
    lastInside: existingItem?.lastInside ?? meta.lastInside ?? null,
  };
  const nextList = existing.some((item) => item.orderId === meta.orderId)
    ? existing.map((item) => (item.orderId === meta.orderId ? mergedMeta : item))
    : [...existing, mergedMeta];

  await writeActiveTripsMeta(nextList);
  await pushCoordinate(pos.coords, nextList);

  const zone = getPalembangZoneStatus(pos.coords.latitude, pos.coords.longitude);
  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    isInsideGeofence: zone.inside,
  };
}

export async function startActiveTripTracking(
  metasOrSingle: ActiveTripMeta | ActiveTripMeta[]
): Promise<void> {
  if (Platform.OS === 'web') return;

  const incoming = Array.isArray(metasOrSingle) ? metasOrSingle : [metasOrSingle];
  if (incoming.length === 0) {
    await stopActiveTripTracking();
    return;
  }

  const prevList = await readActiveTripsMeta();
  const prevMap = new Map(prevList.map((item) => [item.orderId, item.lastInside ?? null]));
  const mergedList = incoming.map((item) => ({
    ...item,
    lastInside: prevMap.get(item.orderId) ?? item.lastInside ?? null,
  }));

  await writeActiveTripsMeta(mergedList);

  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return;

  try {
    const initial = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    await pushCoordinate(initial.coords, mergedList);
  } catch {
    // Lanjutkan ke watcher jika GPS awal belum siap.
  }

  if (foregroundSubscription) {
    foregroundSubscription.remove();
    foregroundSubscription = null;
  }

  foregroundSubscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 20000,
      distanceInterval: 50,
    },
    (loc) => {
      void pushCoordinate(loc.coords);
    }
  );

  try {
    const bg = await Location.requestBackgroundPermissionsAsync();
    if (bg.status === 'granted') {
      const started = await Location.hasStartedLocationUpdatesAsync(TRIP_LOCATION_TASK);
      if (!started) {
        await Location.startLocationUpdatesAsync(TRIP_LOCATION_TASK, {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 30000,
          distanceInterval: 75,
          pausesUpdatesAutomatically: false,
          foregroundService: {
            notificationTitle: 'Vehigo Trip Aktif',
            notificationBody: 'Memantau posisi kendaraan dalam zona Palembang.',
          },
        });
      }

      const geoStarted = await Location.hasStartedGeofencingAsync(TRIP_GEOFENCE_TASK);
      if (!geoStarted) {
        await Location.startGeofencingAsync(TRIP_GEOFENCE_TASK, [PALEMBANG_GEOFENCE_REGION]);
      }
    }
  } catch {
    // Background task tidak didukung di Expo Go; foreground watcher tetap berjalan.
  }
}

export async function stopActiveTripTracking(): Promise<void> {
  if (foregroundSubscription) {
    foregroundSubscription.remove();
    foregroundSubscription = null;
  }
  await writeActiveTripsMeta([]);

  if (Platform.OS === 'web') return;
  try {
    const locStarted = await Location.hasStartedLocationUpdatesAsync(TRIP_LOCATION_TASK);
    if (locStarted) await Location.stopLocationUpdatesAsync(TRIP_LOCATION_TASK);
  } catch {
    // Abaikan jika belum berjalan.
  }
  try {
    const geoStarted = await Location.hasStartedGeofencingAsync(TRIP_GEOFENCE_TASK);
    if (geoStarted) await Location.stopGeofencingAsync(TRIP_GEOFENCE_TASK);
  } catch {
    // Abaikan jika belum berjalan.
  }
}
