import { supabase } from '../lib/supabase';

export type ChargingStation = {
  id: string;
  name: string;
  provider: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  connectors: string[];
  maxPowerKw: number | null;
  externalUrl: string | null;
};

// Referensi SPKLU PLN di Palembang (koordinat perkiraan lokasi alamat) sebagai fallback
// apabila tabel charging_stations belum dimigrasi.
export const PALEMBANG_SPKLU_FALLBACK: ChargingStation[] = [
  {
    id: 'spklu-pln-s2jb',
    name: 'SPKLU PLN UID S2JB Kapten A. Rivai',
    provider: 'PLN SPKLU',
    address: 'Jl. Kapten A. Rivai No. 37, Sungai Pangeran, Ilir Timur I, Palembang',
    city: 'Palembang',
    latitude: -2.9794,
    longitude: 104.7495,
    connectors: ['AC Type 2', 'DC CCS2', 'CHAdeMO'],
    maxPowerKw: 60,
    externalUrl: 'https://portal.pln.co.id/',
  },
  {
    id: 'spklu-pln-demang',
    name: 'SPKLU PLN ULP Demang Lebar Daun',
    provider: 'PLN SPKLU',
    address: 'Jl. Demang Lebar Daun No. 169b, Lorok Pakjo, Ilir Barat I, Palembang',
    city: 'Palembang',
    latitude: -2.9718,
    longitude: 104.7289,
    connectors: ['AC Type 2', 'DC CCS2'],
    maxPowerKw: 50,
    externalUrl: 'https://portal.pln.co.id/',
  },
  {
    id: 'spklu-kantor-gubernur',
    name: 'SPKLU Kantor Gubernur Sumatera Selatan',
    provider: 'PLN SPKLU',
    address: 'Jl. Kapten A. Rivai No. 3, Sungai Pangeran, Ilir Timur I, Palembang',
    city: 'Palembang',
    latitude: -2.9769,
    longitude: 104.7521,
    connectors: ['AC Type 2', 'DC CCS2'],
    maxPowerKw: 50,
    externalUrl: 'https://portal.pln.co.id/',
  },
  {
    id: 'spklu-transmart',
    name: 'SPKLU Transmart Palembang',
    provider: 'PLN SPKLU',
    address: 'Jl. Radial, 26 Ilir, Bukit Kecil, Palembang',
    city: 'Palembang',
    latitude: -2.9825,
    longitude: 104.7466,
    connectors: ['AC Type 2', 'DC CCS2'],
    maxPowerKw: 22,
    externalUrl: 'https://portal.pln.co.id/',
  },
  {
    id: 'spklu-jakabaring',
    name: 'SPKLU ULP Ampera Jakabaring',
    provider: 'PLN SPKLU',
    address: 'Jl. Gubernur H. Bastari, 8 Ulu, Seberang Ulu I, Palembang',
    city: 'Palembang',
    latitude: -3.0148,
    longitude: 104.7839,
    connectors: ['AC Type 2', 'DC CCS2'],
    maxPowerKw: 50,
    externalUrl: 'https://portal.pln.co.id/',
  },
];

export async function fetchChargingStations(): Promise<ChargingStation[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('charging_stations')
      .select('id, name, provider, address, city, latitude, longitude, connectors, max_power_kw, external_url')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error || !data || data.length === 0) {
      return PALEMBANG_SPKLU_FALLBACK;
    }

    return data.map((row: any) => ({
      id: String(row.id),
      name: String(row.name),
      provider: String(row.provider ?? 'PLN SPKLU'),
      address: String(row.address ?? ''),
      city: String(row.city ?? 'Palembang'),
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      connectors: Array.isArray(row.connectors) ? row.connectors.map(String) : ['AC Type 2'],
      maxPowerKw: row.max_power_kw != null ? Number(row.max_power_kw) : null,
      externalUrl: row.external_url ? String(row.external_url) : null,
    }));
  } catch {
    return PALEMBANG_SPKLU_FALLBACK;
  }
}
