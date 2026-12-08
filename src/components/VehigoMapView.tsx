import React from 'react';
import MapView, { Marker, Polygon, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import { StyleProp, ViewStyle } from 'react-native';
import { LatLngPoint } from '../lib/geofence';

export type VehigoMapRef = MapView;

type MapProps = {
  mapRef?: React.RefObject<MapView | null>;
  initialRegion: Region;
  style?: StyleProp<ViewStyle>;
  showsUserLocation?: boolean;
  children?: React.ReactNode;
};

export function VehigoMap({
  mapRef,
  initialRegion,
  style,
  showsUserLocation = false,
  children,
}: MapProps) {
  return (
    <MapView
      ref={mapRef}
      provider={PROVIDER_DEFAULT}
      style={style}
      initialRegion={initialRegion}
      showsUserLocation={showsUserLocation}
      showsMyLocationButton={false}
      showsCompass={false}
    >
      {children}
    </MapView>
  );
}

export function VehigoPolygon({
  coordinates,
  strokeColor = '#30364F',
  fillColor = 'rgba(48, 54, 79, 0.08)',
  strokeWidth = 2.5,
}: {
  coordinates: LatLngPoint[];
  strokeColor?: string;
  fillColor?: string;
  strokeWidth?: number;
}) {
  return (
    <Polygon
      coordinates={coordinates}
      strokeColor={strokeColor}
      fillColor={fillColor}
      strokeWidth={strokeWidth}
    />
  );
}

export const VehigoMarker = Marker;
