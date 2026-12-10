import { ImageSourcePropType } from 'react-native';

export type DemoVehiclePhoto = {
  angle: string;
  source: ImageSourcePropType;
};

type DemoVehicleMedia = {
  cover: ImageSourcePropType;
  photos?: DemoVehiclePhoto[];
};

const MEDIA_BY_PLATE: Record<string, DemoVehicleMedia> = {
  'BG 7010 SM': {
    cover: require('../../assets/vehicles/avanza-cover.jpg'),
    photos: [
      { angle: 'Sisi depan', source: require('../../assets/vehicles/avanza-front.jpg') },
      { angle: 'Sisi kanan', source: require('../../assets/vehicles/avanza-right.jpg') },
      { angle: 'Sisi belakang', source: require('../../assets/vehicles/avanza-rear.jpg') },
      { angle: 'Sisi kiri', source: require('../../assets/vehicles/avanza-left.jpg') },
      { angle: 'Interior', source: require('../../assets/vehicles/avanza-interior.jpg') },
    ],
  },
  'BG 7011 SM': {
    cover: require('../../assets/vehicles/brio-cover.jpg'),
  },
  'BG 7012 SM': {
    cover: require('../../assets/vehicles/xpander-cover.jpg'),
  },
  'BG 7013 SM': {
    cover: require('../../assets/vehicles/innova-cover.jpg'),
  },
  'BG 7014 SM': {
    cover: require('../../assets/vehicles/fortuner-cover.jpg'),
    photos: [
      { angle: 'Sisi depan', source: require('../../assets/vehicles/fortuner-front.jpg') },
      { angle: 'Sisi kanan', source: require('../../assets/vehicles/fortuner-right.jpg') },
      { angle: 'Sisi belakang', source: require('../../assets/vehicles/fortuner-rear.jpg') },
      { angle: 'Sisi kiri', source: require('../../assets/vehicles/fortuner-left.jpg') },
      { angle: 'Interior', source: require('../../assets/vehicles/fortuner-interior.jpg') },
    ],
  },
  'BG 7015 SM': {
    cover: require('../../assets/vehicles/crv-cover.jpg'),
  },
  'BG 7016 SM': {
    cover: require('../../assets/vehicles/bmw320i-cover.jpg'),
  },
  'BG 7017 EV': {
    cover: require('../../assets/vehicles/ioniq5-cover.jpg'),
    photos: [
      { angle: 'Sisi depan', source: require('../../assets/vehicles/ioniq5-front.jpg') },
      { angle: 'Sisi kanan', source: require('../../assets/vehicles/ioniq5-right.jpg') },
      { angle: 'Sisi belakang', source: require('../../assets/vehicles/ioniq5-rear.jpg') },
      { angle: 'Sisi kiri', source: require('../../assets/vehicles/ioniq5-left.jpg') },
      { angle: 'Interior', source: require('../../assets/vehicles/ioniq5-interior.jpg') },
    ],
  },
  'BG 7018 EV': {
    cover: require('../../assets/vehicles/airev-cover.jpg'),
    photos: [
      { angle: 'Sisi depan', source: require('../../assets/vehicles/airev-front.jpg') },
      { angle: 'Sisi kanan', source: require('../../assets/vehicles/airev-right.jpg') },
      { angle: 'Sisi belakang', source: require('../../assets/vehicles/airev-rear.jpg') },
      { angle: 'Sisi kiri', source: require('../../assets/vehicles/airev-left.jpg') },
      { angle: 'Interior', source: require('../../assets/vehicles/airev-interior.jpg') },
    ],
  },
  'BG 7019 EV': {
    cover: require('../../assets/vehicles/atto3-cover.jpg'),
    photos: [
      { angle: 'Sisi depan', source: require('../../assets/vehicles/atto3-front.jpg') },
      { angle: 'Sisi kanan', source: require('../../assets/vehicles/atto3-right.jpg') },
      { angle: 'Sisi belakang', source: require('../../assets/vehicles/atto3-rear.jpg') },
      { angle: 'Sisi kiri', source: require('../../assets/vehicles/atto3-left.jpg') },
      { angle: 'Interior', source: require('../../assets/vehicles/atto3-interior.jpg') },
    ],
  },
};

export function getDemoVehicleMedia(plate?: string | null): DemoVehicleMedia | null {
  if (!plate) return null;
  return MEDIA_BY_PLATE[plate.trim().toUpperCase()] ?? null;
}
