import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { upsertTripLocation } from '../api/tracking';
import { getPalembangZoneStatus, PALEMBANG_GEOFENCE_REGION } from './geofence';

export const TRIP_LOCATION_TASK = 'vehigo-trip-location-task';
export const TRIP_GEOFENCE_TASK = 'vehigo-trip-geofence-task';
const ACTIVE_TRIP_STORAGE_KEY = 'vehigo_active_trip_meta';

export type ActiveTripMeta = {
  orderId: string;
  vehicleId: string;
  renterId: string;
  mitraId: string;
  lastInside?: boolean | null;
};

let foregroundSubscription: Location.LocationSubscription | null = null;

async function readActiveTripMeta(): Promise<ActiveTripMeta | null> {
  if (Platform.OS === 'web') return null;
  try {
    const raw = await SecureStore.getItemAsync(ACTIVE_TRIP_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ActiveTripMeta) : null;
  } catch {
    return null;
  }
}

async function writeActiveTripMeta(meta: ActiveTripMeta | null): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (!meta) {
      await SecureStore.deleteItemAsync(ACTIVE_TRIP_STORAGE_KEY);
    } else {
      await SecureStore.setItemAsync(ACTIVE_TRIP_STORAGE_KEY, JSON.stringify(meta));
    }
  } catch {
    // Abaikan error penyimpanan sementara.
  }
}

async function pushCoordinate(
  coords: { latitude: number; longitude: number; heading?: number | null; speed?: number | null },
  metaOverride?: ActiveTripMeta
): Promise<void> {
  const meta = metaOverride ?? (await readActiveTripMeta());
  if (!meta) return;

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
      await writeActiveTripMeta({ ...meta, lastInside: result.isInsideGeofence });
    }
  } catch {
    // Jaringan atau RLS menolak update; coba lagi pada tick berikutnya.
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
      const payload = data as {
        eventType?: Location.GeofencingEventType;
        region?: Location.LocationRegion;
      };
      if (!payload.region) return;
      const meta = await readActiveTripMeta();
      if (!meta) return;
      const status = getPalembangZoneStatus(
        payload.region.latitude,
        payload.region.longitude
      );
      await writeActiveTripMeta({ ...meta, lastInside: status.inside });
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
  await writeActiveTripMeta(meta);
  await pushCoordinate(pos.coords, meta);
  const zone = getPalembangZoneStatus(pos.coords.latitude, pos.coords.longitude);
  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    isInsideGeofence: zone.inside,
  };
}

export async function startActiveTripTracking(meta: ActiveTripMeta): Promise<void> {
  if (Platform.OS === 'web') return;

  await writeActiveTripMeta(meta);

  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return;

  try {
    const initial = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    await pushCoordinate(initial.coords, meta);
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
  await writeActiveTripMeta(null);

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
