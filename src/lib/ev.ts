import { Linking, Platform } from 'react-native';

export const EV_SAFE_RANGE_FACTOR = 0.85;
export const EV_CONNECTOR_OPTIONS = ['AC Type 2', 'DC CCS2', 'CHAdeMO'] as const;

export type EvConnectorType = (typeof EV_CONNECTOR_OPTIONS)[number] | string;

export type RangeCheckResult = {
  exceedsSafeRange: boolean;
  safeRangeKm: number;
  estimatedRangeKm: number;
  estimatedDistanceKm: number;
};

export function evaluateTripRangeWarning(
  estimatedDistanceKm: number | null | undefined,
  estimatedRangeKm: number | null | undefined
): RangeCheckResult {
  const dist = Number(estimatedDistanceKm ?? 0);
  const range = Number(estimatedRangeKm ?? 0);
  const safeRangeKm = Math.round(range * EV_SAFE_RANGE_FACTOR);

  if (!Number.isFinite(dist) || dist <= 0 || !Number.isFinite(range) || range <= 0) {
    return {
      exceedsSafeRange: false,
      safeRangeKm,
      estimatedRangeKm: range,
      estimatedDistanceKm: dist,
    };
  }

  return {
    exceedsSafeRange: dist > safeRangeKm,
    safeRangeKm,
    estimatedRangeKm: range,
    estimatedDistanceKm: dist,
  };
}

export function calculateEvRechargeFee(params: {
  endSocPercent: number | null | undefined;
  requiredReturnSocPercent: number | null | undefined;
  batteryCapacityKwh: number | null | undefined;
  rechargeFeePerKwh: number | null | undefined;
}): { missingPercent: number; missingKwh: number; fee: number } {
  const endSoc = Number(params.endSocPercent ?? 100);
  const requiredSoc = Number(params.requiredReturnSocPercent ?? 30);
  const capacity = Number(params.batteryCapacityKwh ?? 0);
  const rate = Number(params.rechargeFeePerKwh ?? 0);

  if (!Number.isFinite(endSoc) || !Number.isFinite(requiredSoc)) {
    return { missingPercent: 0, missingKwh: 0, fee: 0 };
  }

  const missingPercent = Math.max(0, Math.round(requiredSoc - endSoc));
  if (missingPercent === 0 || capacity <= 0 || rate <= 0) {
    return { missingPercent, missingKwh: 0, fee: 0 };
  }

  const missingKwh = Number(((missingPercent / 100) * capacity).toFixed(2));
  const fee = Math.max(0, Math.round(missingKwh * rate));
  return { missingPercent, missingKwh, fee };
}

export function formatChargingConnectors(connectors?: string[] | null): string {
  if (!connectors || connectors.length === 0) return 'AC Type 2';
  return connectors.join(' • ');
}

export function formatBatteryUpdatedLabel(iso?: string | null): string {
  if (!iso) return 'Diperbarui saat serah terima';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Diperbarui saat serah terima';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Baru saja diperbarui';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} hari lalu`;
}

export async function openPlnMobileOrSpkluGuide(fallbackWebUrl?: string | null): Promise<boolean> {
  const storeOrWebUrl =
    fallbackWebUrl ||
    (Platform.OS === 'ios'
      ? 'https://apps.apple.com/id/app/pln-mobile/id1510903399'
      : 'https://play.google.com/store/apps/details?id=com.icon.pln123');

  const candidates =
    Platform.OS === 'web'
      ? ['https://portal.pln.co.id/']
      : ['plnmobile://', storeOrWebUrl, 'https://portal.pln.co.id/'];

  for (const url of candidates) {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported || url.startsWith('http')) {
        await Linking.openURL(url);
        return true;
      }
    } catch {
      // Coba kandidat tautan berikutnya
    }
  }
  return false;
}
