/* eslint-disable @typescript-eslint/no-require-imports */
export type Vehicle3DModelKey = 'sedan' | 'sedan2' | 'suv';

export const VEHICLE_3D_MODEL_MODULES: Record<Vehicle3DModelKey, number> = {
  sedan: require('../../assets/models/sedan.glb'),
  sedan2: require('../../assets/models/sedan2.glb'),
  suv: require('../../assets/models/suv.glb'),
};

const MODEL_BY_PLATE: Record<string, Vehicle3DModelKey> = {
  'BG 7010 SM': 'suv',
  'BG 7011 SM': 'sedan',
  'BG 7012 SM': 'suv',
  'BG 7013 SM': 'suv',
  'BG 7014 SM': 'suv',
  'BG 7015 SM': 'suv',
  'BG 7016 SM': 'sedan2',
  'BG 7017 EV': 'suv',
  'BG 7018 EV': 'sedan',
  'BG 7019 EV': 'suv',
};

export function getVehicle3DModelKey(plate?: string | null, name?: string | null): Vehicle3DModelKey {
  if (plate) {
    const byPlate = MODEL_BY_PLATE[plate.trim().toUpperCase()];
    if (byPlate) return byPlate;
  }

  const label = (name ?? '').toLowerCase();
  if (/avanza|xpander|innova|fortuner|cr-?v|terios|rush|suv|ioniq|atto|mpv/.test(label)) return 'suv';
  if (/brio|agya|ayla|air ev|city car|hatchback/.test(label)) return 'sedan';
  return 'sedan2';
}
