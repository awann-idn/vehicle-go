export type LatLngPoint = {
  latitude: number;
  longitude: number;
};

export const PALEMBANG_CENTER: LatLngPoint = {
  latitude: -2.976074,
  longitude: 104.775431,
};

export const PALEMBANG_INITIAL_REGION = {
  latitude: PALEMBANG_CENTER.latitude,
  longitude: PALEMBANG_CENTER.longitude,
  latitudeDelta: 0.16,
  longitudeDelta: 0.16,
};

/**
 * Polygon perimeter administratif Kota Palembang (bandara SMB II / Sukarami di barat laut,
 * Sematang Borang di timur laut, Plaju & Jakabaring di selatan, Gandus di barat daya).
 */
export const PALEMBANG_POLYGON: LatLngPoint[] = [
  { latitude: -2.8785, longitude: 104.6960 },
  { latitude: -2.8740, longitude: 104.7420 },
  { latitude: -2.8850, longitude: 104.7980 },
  { latitude: -2.9090, longitude: 104.8440 },
  { latitude: -2.9480, longitude: 104.8580 },
  { latitude: -2.9960, longitude: 104.8540 },
  { latitude: -3.0460, longitude: 104.8280 },
  { latitude: -3.0680, longitude: 104.7820 },
  { latitude: -3.0610, longitude: 104.7320 },
  { latitude: -3.0380, longitude: 104.6880 },
  { latitude: -2.9950, longitude: 104.6620 },
  { latitude: -2.9450, longitude: 104.6640 },
  { latitude: -2.9050, longitude: 104.6740 },
];

/**
 * Fallback circular region untuk native geofencing OS (`expo-location`).
 */
export const PALEMBANG_GEOFENCE_REGION = {
  identifier: 'palembang-city-zone',
  latitude: PALEMBANG_CENTER.latitude,
  longitude: PALEMBANG_CENTER.longitude,
  radius: 13500,
  notifyOnEnter: true,
  notifyOnExit: true,
};

export function isPointInPolygon(
  latitude: number,
  longitude: number,
  polygon: LatLngPoint[] = PALEMBANG_POLYGON
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].latitude;
    const yi = polygon[i].longitude;
    const xj = polygon[j].latitude;
    const yj = polygon[j].longitude;

    const intersect =
      yi > longitude !== yj > longitude &&
      latitude < ((xj - xi) * (longitude - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371;
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function pointToSegmentKm(p: LatLngPoint, a: LatLngPoint, b: LatLngPoint): number {
  const avgLatRad = toRadians((a.latitude + b.latitude) / 2);
  const kx = 111.32 * Math.cos(avgLatRad);
  const ky = 110.574;

  const px = p.longitude * kx;
  const py = p.latitude * ky;
  const ax = a.longitude * kx;
  const ay = a.latitude * ky;
  const bx = b.longitude * kx;
  const by = b.latitude * ky;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);

  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function distanceToBoundaryKm(
  latitude: number,
  longitude: number,
  polygon: LatLngPoint[] = PALEMBANG_POLYGON
): number {
  const p = { latitude, longitude };
  let minKm = Infinity;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const d = pointToSegmentKm(p, a, b);
    if (d < minKm) minKm = d;
  }
  return Number.isFinite(minKm) ? minKm : 0;
}

export type ZoneStatus = {
  inside: boolean;
  level: 'safe' | 'near_border' | 'outside';
  distanceToBorderKm: number;
  label: string;
};

export function getPalembangZoneStatus(latitude: number, longitude: number): ZoneStatus {
  const inside = isPointInPolygon(latitude, longitude, PALEMBANG_POLYGON);
  const distanceToBorderKm = distanceToBoundaryKm(latitude, longitude, PALEMBANG_POLYGON);

  if (!inside) {
    return {
      inside: false,
      level: 'outside',
      distanceToBorderKm,
      label: 'Di Luar Zona Palembang',
    };
  }

  if (distanceToBorderKm <= 1.2) {
    return {
      inside: true,
      level: 'near_border',
      distanceToBorderKm,
      label: 'Mendekati Batas Palembang',
    };
  }

  return {
    inside: true,
    level: 'safe',
    distanceToBorderKm,
    label: 'Dalam Zona Palembang',
  };
}
