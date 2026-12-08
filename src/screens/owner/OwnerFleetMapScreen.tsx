import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Car,
  Crosshair,
  ExternalLink,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { VehigoMap, VehigoMapRef, VehigoMarker, VehigoPolygon } from '../../components/VehigoMapView';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useAuth } from '../../features/auth/useAuth';
import { useMitraFleetLocations } from '../../hooks/useTracking';
import { TripLocation } from '../../api/tracking';
import { getOrCreateChat } from '../../api/chat';
import { PALEMBANG_INITIAL_REGION, PALEMBANG_POLYGON } from '../../lib/geofence';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerFleetMap'>;
type FilterKind = 'Semua' | 'Aman' | 'Keluar Zona' | 'Offline';

function formatRelativeMinutes(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return 'Baru saja';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins} mnt lalu`;
  const hrs = Math.floor(mins / 60);
  return `${hrs} jam lalu`;
}

export default function OwnerFleetMapScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<VehigoMapRef | null>(null);
  const { user } = useAuth();
  const { data: locations = [], isLoading } = useMitraFleetLocations(user?.id);

  const [filter, setFilter] = useState<FilterKind>('Semua');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    route.params?.focusOrderId ?? null
  );

  const filtered = useMemo(() => {
    return locations.filter((item) => {
      if (filter === 'Aman') return item.isInsideGeofence && !item.isStale;
      if (filter === 'Keluar Zona') return !item.isInsideGeofence;
      if (filter === 'Offline') return item.isStale;
      return true;
    });
  }, [filter, locations]);

  const selected = useMemo(
    () =>
      filtered.find((item) => item.orderId === selectedOrderId) ??
      locations.find((item) => item.orderId === selectedOrderId) ??
      filtered[0] ??
      null,
    [filtered, locations, selectedOrderId]
  );

  useEffect(() => {
    if (!route.params?.focusOrderId) return;
    const target = locations.find((l) => l.orderId === route.params?.focusOrderId);
    if (target) {
      mapRef.current?.animateToRegion({
        latitude: target.latitude,
        longitude: target.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      });
    }
  }, [locations, route.params?.focusOrderId]);

  const focusPin = (item: TripLocation) => {
    setSelectedOrderId(item.orderId);
    mapRef.current?.animateToRegion({
      latitude: item.latitude,
      longitude: item.longitude,
      latitudeDelta: 0.05,
      longitudeDelta: 0.05,
    });
  };

  const handleChatRenter = async (item: TripLocation) => {
    if (!user) return;
    try {
      const chat = await getOrCreateChat(item.orderId, item.renterId, user.id);
      navigation.navigate('OwnerChatDetail', { id: chat.id });
    } catch (error) {
      Alert.alert('Chat tidak tersedia', error instanceof Error ? error.message : 'Coba lagi.');
    }
  };

  const outsideCount = locations.filter((l) => !l.isInsideGeofence).length;

  return (
    <View style={styles.root}>
      <View style={styles.mapWrap}>
        <VehigoMap
          mapRef={mapRef}
          style={styles.map}
          initialRegion={PALEMBANG_INITIAL_REGION}
        >
          <VehigoPolygon
            coordinates={PALEMBANG_POLYGON}
            strokeColor={outsideCount > 0 ? colors.danger : colors.primary}
            fillColor="rgba(48, 54, 79, 0.07)"
            strokeWidth={2.5}
          />

          {filtered.map((item) => {
            const isSelected = selected?.orderId === item.orderId;
            const pinColor = !item.isInsideGeofence
              ? colors.danger
              : item.isStale
                ? colors.text.muted
                : colors.success;
            return (
              <VehigoMarker
                key={item.orderId}
                coordinate={{ latitude: item.latitude, longitude: item.longitude }}
                title={`${item.renterName} (${item.orderCode})`}
                description={`${item.vehicleName} • ${item.plate}`}
                onPress={() => focusPin(item)}
              >
                <View style={styles.pinWrap}>
                  <View
                    style={[
                      styles.pinCircle,
                      { backgroundColor: pinColor },
                      isSelected && styles.pinCircleSelected,
                    ]}
                  >
                    <Car size={14} color={colors.text.white} />
                  </View>
                  <View
                    style={[
                      styles.pinCodeTag,
                      isSelected && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pinCodeText,
                        isSelected && { color: colors.text.white },
                      ]}
                      numberOfLines={1}
                    >
                      {item.orderCode}
                    </Text>
                  </View>
                </View>
              </VehigoMarker>
            );
          })}
        </VehigoMap>

        {/* Top bar */}
        <View style={[styles.topOverlay, { top: Math.max(insets.top, 12) + 6 }]}>
          <Pressable style={styles.circleBtn} onPress={() => navigation.goBack()}>
            <ArrowLeft size={19} color={colors.text.primary} />
          </Pressable>

          <View style={styles.titlePill}>
            <Text style={styles.titlePillText}>
              Radar Armada • {locations.length} aktif
            </Text>
          </View>

          <Pressable
            style={styles.circleBtn}
            onPress={() => mapRef.current?.animateToRegion(PALEMBANG_INITIAL_REGION)}
          >
            <Crosshair size={19} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      {/* Bottom Sheet */}
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.handle} />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {(['Semua', 'Aman', 'Keluar Zona', 'Offline'] as FilterKind[]).map((item) => {
            const active = filter === item;
            return (
              <Pressable
                key={item}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(item)}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {isLoading ? (
          <Text style={styles.emptyText}>Memuat posisi armada...</Text>
        ) : !selected ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Belum ada penyewa aktif di peta</Text>
            <Text style={styles.emptyText}>
              Posisi penyewa dengan pesanan berstatus Berlangsung akan tampil di sini secara real-time.
            </Text>
          </View>
        ) : (
          <View style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.renterName} numberOfLines={1}>
                  {selected.renterName}
                </Text>
                <Text style={styles.vehicleSub} numberOfLines={1}>
                  {selected.orderCode} • {selected.vehicleName} ({selected.plate})
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: !selected.isInsideGeofence
                      ? '#FEE4E2'
                      : selected.isStale
                        ? colors.surfaceMuted
                        : '#E6F4EC',
                  },
                ]}
              >
                {!selected.isInsideGeofence ? (
                  <ShieldAlert size={12} color={colors.danger} />
                ) : selected.isStale ? (
                  <WifiOff size={12} color={colors.text.secondary} />
                ) : (
                  <ShieldCheck size={12} color={colors.success} />
                )}
                <Text
                  style={[
                    styles.statusBadgeText,
                    {
                      color: !selected.isInsideGeofence
                        ? colors.danger
                        : selected.isStale
                          ? colors.text.secondary
                          : colors.success,
                    },
                  ]}
                >
                  {!selected.isInsideGeofence
                    ? 'Keluar Zona'
                    : selected.isStale
                      ? 'Offline'
                      : 'Aman'}
                </Text>
              </View>
            </View>

            <Text style={styles.updatedText}>
              Update terakhir: {formatRelativeMinutes(selected.updatedAt)} • Zona {selected.zoneName}
            </Text>

            {filtered.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.switcherRow}
              >
                {filtered.map((item) => {
                  const active = item.orderId === selected.orderId;
                  return (
                    <Pressable
                      key={item.orderId}
                      style={[styles.switcherPill, active && styles.switcherPillActive]}
                      onPress={() => focusPin(item)}
                    >
                      <Text
                        style={[
                          styles.switcherText,
                          active && styles.switcherTextActive,
                        ]}
                      >
                        {item.orderCode}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            <View style={styles.actionsRow}>
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => navigation.navigate('OwnerOrderDetail', { id: selected.orderId })}
              >
                <ExternalLink size={15} color={colors.primary} />
                <Text style={styles.secondaryBtnText}>Detail Order</Text>
              </Pressable>

              <Pressable
                style={styles.primaryBtn}
                onPress={() => handleChatRenter(selected)}
              >
                <MessageCircle size={15} color={colors.text.white} />
                <Text style={styles.primaryBtnText}>Chat Penyewa</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  mapWrap: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  topOverlay: {
    position: 'absolute',
    left: spacing.base,
    right: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.stroke,
    shadowColor: '#1A2138',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  titlePill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  titlePillText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.text.primary,
  },
  pinWrap: {
    alignItems: 'center',
    gap: 3,
  },
  pinCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.text.white,
  },
  pinCircleSelected: {
    transform: [{ scale: 1.15 }],
    borderColor: colors.primary,
  },
  pinCodeTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  pinCodeText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 9,
    color: colors.text.primary,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    marginTop: -22,
    borderTopWidth: 1,
    borderColor: colors.stroke,
    shadowColor: '#1A2138',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  filterRow: {
    gap: 8,
    paddingBottom: spacing.md,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.surfaceMuted,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 12,
    color: colors.text.secondary,
  },
  filterTextActive: {
    color: colors.text.white,
  },
  emptyBox: {
    paddingVertical: spacing.md,
    gap: 4,
  },
  emptyTitle: {
    ...typography.h3,
    fontSize: 16,
  },
  emptyText: {
    ...typography.caption,
    color: colors.text.muted,
    lineHeight: 18,
  },
  detailCard: {
    gap: 10,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  renterName: {
    ...typography.h3,
    fontSize: 17,
  },
  vehicleSub: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 11,
  },
  updatedText: {
    ...typography.caption,
    color: colors.text.muted,
  },
  switcherRow: {
    gap: 6,
  },
  switcherPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.surfaceMuted,
  },
  switcherPillActive: {
    backgroundColor: colors.secondaryButton,
  },
  switcherText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    color: colors.text.secondary,
  },
  switcherTextActive: {
    color: colors.primary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: 2,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
  },
  secondaryBtnText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.primary,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  primaryBtnText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.text.white,
  },
});
