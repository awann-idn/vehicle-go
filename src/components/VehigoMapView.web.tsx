import React, { useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LatLngPoint } from '../lib/geofence';

export type VehigoMapRef = {
  animateToRegion: (region: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  }) => void;
};

type MapProps = {
  mapRef?: React.RefObject<VehigoMapRef | null>;
  initialRegion: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  };
  style?: StyleProp<ViewStyle>;
  showsUserLocation?: boolean;
  children?: React.ReactNode;
};

type ExtractedPolygon = {
  coordinates: LatLngPoint[];
  strokeColor: string;
  fillColor: string;
};

type ExtractedMarker = {
  coordinate: LatLngPoint;
  title?: string;
  description?: string;
  onPress?: () => void;
};

function extractMapOverlays(children: React.ReactNode) {
  const polygons: ExtractedPolygon[] = [];
  const markers: ExtractedMarker[] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as Record<string, unknown>;
    if (Array.isArray(props.coordinates)) {
      polygons.push({
        coordinates: props.coordinates as LatLngPoint[],
        strokeColor: (props.strokeColor as string) || '#30364F',
        fillColor: (props.fillColor as string) || 'rgba(48, 54, 79, 0.12)',
      });
    } else if (
      props.coordinate &&
      typeof (props.coordinate as LatLngPoint).latitude === 'number' &&
      typeof (props.coordinate as LatLngPoint).longitude === 'number'
    ) {
      markers.push({
        coordinate: props.coordinate as LatLngPoint,
        title: typeof props.title === 'string' ? props.title : undefined,
        description: typeof props.description === 'string' ? props.description : undefined,
        onPress: typeof props.onPress === 'function' ? (props.onPress as () => void) : undefined,
      });
    }
  });

  return { polygons, markers };
}

export function VehigoMap({ mapRef, initialRegion, style, children }: MapProps) {
  const { polygons, markers } = useMemo(() => extractMapOverlays(children), [children]);
  const [regionOverride, setRegionOverride] = useState(initialRegion);

  useImperativeHandle(
    mapRef,
    () => ({
      animateToRegion: (nextRegion) => {
        setRegionOverride(nextRegion);
      },
    }),
    []
  );

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type !== 'vehigo-map-marker') return;
      const idx = Number(event.data.index);
      if (Number.isInteger(idx) && markers[idx]?.onPress) {
        markers[idx].onPress?.();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [markers]);

  const html = useMemo(() => {
    const activeRegion = regionOverride ?? initialRegion;
    const zoom = activeRegion.latitudeDelta <= 0.06 ? 13 : 11;
    const payload = JSON.stringify({
      center: [activeRegion.latitude, activeRegion.longitude],
      zoom,
      polygons,
      markers: markers.map((m) => ({
        coordinate: m.coordinate,
        title: m.title,
        description: m.description,
      })),
    });

    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #E8ECF4; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  const cfg = ${payload};
  const map = L.map('map', { zoomControl: false }).setView(cfg.center, cfg.zoom);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  cfg.polygons.forEach(p => {
    const latlngs = p.coordinates.map(c => [c.latitude, c.longitude]);
    L.polygon(latlngs, {
      color: p.strokeColor,
      weight: 2.5,
      fillColor: p.strokeColor,
      fillOpacity: 0.12
    }).addTo(map);
  });
  cfg.markers.forEach((m, idx) => {
    const marker = L.marker([m.coordinate.latitude, m.coordinate.longitude]).addTo(map);
    if (m.title || m.description) {
      marker.bindPopup('<b>' + (m.title || '') + '</b><br/>' + (m.description || ''));
    }
    marker.on('click', () => {
      window.parent.postMessage({ type: 'vehigo-map-marker', index: idx }, '*');
    });
  });
</script>
</body>
</html>`;
  }, [initialRegion, markers, polygons, regionOverride]);

  return (
    <View style={[styles.webMap, style]}>
      <iframe
        title="Vehigo Palembang Map"
        srcDoc={html}
        style={{ width: '100%', height: '100%', border: 'none' }}
      />
    </View>
  );
}

export function VehigoPolygon(_props: {
  coordinates: LatLngPoint[];
  strokeColor?: string;
  fillColor?: string;
  strokeWidth?: number;
}) {
  return null;
}

export function VehigoMarker(_props: {
  coordinate: LatLngPoint;
  title?: string;
  description?: string;
  onPress?: () => void;
  children?: React.ReactNode;
}) {
  return null;
}

const styles = StyleSheet.create({
  webMap: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#E8ECF4',
  },
});
