import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import {
  ArrowLeft,
  Building2,
  Car,
  Crosshair,
  MessageCircle,
  Navigation,
  ShieldAlert,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { VehigoMap, VehigoMapRef, VehigoMarker, VehigoPolygon } from '../../components/VehigoMapView';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useAuth } from '../../features/auth/useAuth';
import { useMitras } from '../../hooks/useMitras';
import { useOrders } from '../../hooks/useOrders';
import { useMyTripLocation } from '../../hooks/useTracking';
import { useChargingStations } from '../../hooks/useChargingStations';
import { ChargingStation } from '../../api/chargingStations';
import { getOrCreateChat } from '../../api/chat';
import { openPlnMobileOrSpkluGuide } from '../../lib/ev';
import {
  getPalembangZoneStatus,
  PALEMBANG_CENTER,
  PALEMBANG_INITIAL_REGION,
  PALEMBANG_POLYGON,
} from '../../lib/geofence';
import { pingCurrentTripLocation } from '../../lib/locationTracker';

type Props = NativeStackScreenProps<RootStackParamList, 'RenterMap'>;

export default function RenterMapScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<VehigoMapRef | null>(null);
  const { user } = useAuth();
  const { data: mitras = [] } = useMitras();
  const { data: orders = [] } = useOrders('renter', user?.id);
  const { data: chargingStations = [] } = useChargingStations();

  const activeOrder = useMemo(() => {
    if (route.params?.orderId) {
      return orders.find((o) => o.id === route.params?.orderId) ?? null;
    }
    return orders.find((o) => o.status === 'Berlangsung') ?? null;
  }, [orders, route.params?.orderId]);

  const [userMode, setUserMode] = useState<'discovery' | 'trip' | null>(null);
  const mode = userMode ?? route.params?.mode ?? (route.params?.orderId ? 'trip' : 'discovery');
  const setMode = setUserMode;
  const [showSpklu, setShowSpklu] = useState<boolean>(Boolean(route.params?.showSpklu));
  const [selectedStation, setSelectedStation] = useState<ChargingStation | null>(null);
  const [rentalType, setRentalType] = useState<'Lepas Kunci' | 'Dengan Sopir'>('Lepas Kunci');
  const [selectedMitraId, setSelectedMitraId] = useState<string | null>(null);
  const [localCoord, setLocalCoord] = useState<{ latitude: number; longitude: number } | null>(null);
  const [pinging, setPinging] = useState(false);

  const { data: tripLocation } = useMyTripLocation(
    mode === 'trip' ? activeOrder?.id : undefined,
    user?.id
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const fg = await Location.requestForegroundPermissionsAsync();
        if (fg.status !== 'granted' || !mounted) return;
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (mounted) {
          setLocalCoord({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        }
      } catch {
        // Fallback ke pusat Palembang jika GPS belum tersedia.
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const currentPoint = useMemo(() => {
    if (tripLocation) {
      return { latitude: tripLocation.latitude, longitude: tripLocation.longitude };
    }
    return localCoord ?? PALEMBANG_CENTER;
  }, [localCoord, tripLocation]);

  const zoneStatus = useMemo(
    () => getPalembangZoneStatus(currentPoint.latitude, currentPoint.longitude),
    [currentPoint.latitude, currentPoint.longitude]
  );

  const mitrasWithCoords = useMemo(
    () =>
      mitras.filter(
        (m): m is typeof m & { latitude: number; longitude: number } =>
          typeof m.latitude === 'number' && typeof m.longitude === 'number'
      ),
    [mitras]
  );

  const selectedMitra = useMemo(
    () => mitrasWithCoords.find((m) => m.id === selectedMitraId) ?? mitrasWithCoords[0] ?? null,
    [mitrasWithCoords, selectedMitraId]
  );

  const recenter = () => {
    mapRef.current?.animateToRegion({
      latitude: mode === 'trip' ? currentPoint.latitude : PALEMBANG_CENTER.latitude,
      longitude: mode === 'trip' ? currentPoint.longitude : PALEMBANG_CENTER.longitude,
      latitudeDelta: mode === 'trip' ? 0.06 : PALEMBANG_INITIAL_REGION.latitudeDelta,
      longitudeDelta: mode === 'trip' ? 0.06 : PALEMBANG_INITIAL_REGION.longitudeDelta,
    });
  };

  const handleManualPing = async () => {
    if (!activeOrder || !user || !activeOrder.vehicleId || !activeOrder.mitraId) return;
    setPinging(true);
    try {
      const res = await pingCurrentTripLocation({
        orderId: activeOrder.id,
        vehicleId: activeOrder.vehicleId,
        renterId: user.id,
        mitraId: activeOrder.mitraId,
      });
      if (!res) {
        Alert.alert('Izin lokasi diperlukan', 'Aktifkan izin lokasi untuk memperbarui posisi Anda.');
      } else {
        setLocalCoord({ latitude: res.latitude, longitude: res.longitude });
        mapRef.current?.animateToRegion({
          latitude: res.latitude,
          longitude: res.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      }
    } catch (error) {
      Alert.alert('Gagal memperbarui', error instanceof Error ? error.message : 'Coba lagi.');
    } finally {
      setPinging(false);
    }
  };

  const handleChatMitra = async () => {
    if (!user || !activeOrder?.mitraId) return;
    try {
      const chat = await getOrCreateChat(activeOrder.id, user.id, activeOrder.mitraId);
      navigation.navigate('ChatDetail', { id: chat.id });
    } catch (error) {
      Alert.alert('Chat tidak tersedia', error instanceof Error ? error.message : 'Coba lagi.');
    }
  };

  const zoneColors =
    zoneStatus.level === 'outside'
      ? { bg: '#FEE4E2', fg: colors.danger, stroke: colors.danger, fill: 'rgba(180, 35, 24, 0.10)' }
      : zoneStatus.level === 'near_border'
        ? { bg: '#FEF0C7', fg: colors.warning, stroke: colors.warning, fill: 'rgba(176, 122, 30, 0.08)' }
        : { bg: '#E6F4EC', fg: colors.success, stroke: colors.primary, fill: 'rgba(48, 54, 79, 0.08)' };

  return (
    <View style={styles.root}>
      <View style={styles.mapWrap}>
        <VehigoMap
          mapRef={mapRef}
          style={styles.map}
          initialRegion={PALEMBANG_INITIAL_REGION}
          showsUserLocation={mode === 'discovery'}
        >
          <VehigoPolygon
            coordinates={PALEMBANG_POLYGON}
            strokeColor={zoneColors.stroke}
            fillColor={zoneColors.fill}
            strokeWidth={2.5}
          />

          {mode === 'discovery' ? (
            mitrasWithCoords.map((mitra) => (
              <VehigoMarker
                key={mitra.id}
                coordinate={{ latitude: mitra.latitude, longitude: mitra.longitude }}
                title={mitra.name}
                description={`${mitra.units} unit tersedia`}
                onPress={() => {
                  setSelectedMitraId(mitra.id);
                  setSelectedStation(null);
                }}
              >
                <View
                  style={[
                    styles.pinBubble,
                    selectedMitra?.id === mitra.id && styles.pinBubbleActive,
                  ]}
                >
                  <Building2
                    size={14}
                    color={selectedMitra?.id === mitra.id ? colors.text.white : colors.primary}
                  />
                  <Text
                    style={[
                      styles.pinLabel,
                      selectedMitra?.id === mitra.id && styles.pinLabelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {mitra.name.split(' ')[0]}
                  </Text>
                </View>
              </VehigoMarker>
            ))
          ) : activeOrder ? (
            <VehigoMarker
              coordinate={currentPoint}
              title={`ID ${activeOrder.code}`}
              description={`${activeOrder.vehicle} • ${zoneStatus.label}`}
            >
              <View style={styles.myTripPinWrap}>
                <View
                  style={[
                    styles.myTripPinHalo,
                    { backgroundColor: zoneStatus.inside ? 'rgba(31, 122, 77, 0.22)' : 'rgba(180, 35, 24, 0.24)' },
                  ]}
                >
                  <View
                    style={[
                      styles.myTripPinCore,
                      { backgroundColor: zoneStatus.inside ? colors.primary : colors.danger },
                    ]}
                  >
                    <Car size={16} color={colors.text.white} />
                  </View>
                </View>
                <View style={styles.myTripCodeBadge}>
                  <Text style={styles.myTripCodeText}>{activeOrder.code}</Text>
                </View>
              </View>
            </VehigoMarker>
          ) : null}

          {showSpklu
            ? chargingStations.map((station) => (
                <VehigoMarker
                  key={station.id}
                  coordinate={{ latitude: station.latitude, longitude: station.longitude }}
                  title={station.name}
                  description={`${station.connectors.join(', ')}${station.maxPowerKw ? ` • ${station.maxPowerKw} kW` : ''}`}
                  onPress={() => setSelectedStation(station)}
                >
                  <View
                    style={[
                      styles.spkluPin,
                      selectedStation?.id === station.id && styles.spkluPinActive,
                    ]}
                  >
                    <Zap size={12} color={colors.text.white} />
                    <Text style={styles.spkluPinText} numberOfLines={1}>
                      SPKLU
                    </Text>
                  </View>
                </VehigoMarker>
              ))
            : null}
        </VehigoMap>

        {/* Floating top controls */}
        <View style={[styles.topOverlay, { top: Math.max(insets.top, 12) + 6 }]}>
          <Pressable style={styles.circleBtn} onPress={() => navigation.goBack()}>
            <ArrowLeft size={19} color={colors.text.primary} />
          </Pressable>

          {activeOrder ? (
            <View style={styles.modeSwitch}>
              <Pressable
                style={[styles.modeBtn, mode === 'discovery' && styles.modeBtnActive]}
                onPress={() => setMode('discovery')}
              >
                <Text style={[styles.modeText, mode === 'discovery' && styles.modeTextActive]}>
                  Jelajah Mitra
                </Text>
              </Pressable>
              <Pressable
                style={[styles.modeBtn, mode === 'trip' && styles.modeBtnActive]}
                onPress={() => setMode('trip')}
              >
                <Text style={[styles.modeText, mode === 'trip' && styles.modeTextActive]}>
                  Sewa Saya
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.zoneTitlePill}>
              <Text style={styles.zoneTitleText}>Area Palembang</Text>
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              style={[styles.spkluToggleBtn, showSpklu && styles.spkluToggleBtnActive]}
              onPress={() => {
                setShowSpklu((prev) => {
                  const next = !prev;
                  if (!next) setSelectedStation(null);
                  return next;
                });
              }}
            >
              <Zap size={15} color={showSpklu ? colors.text.white : colors.success} />
              <Text style={[styles.spkluToggleText, showSpklu && { color: colors.text.white }]}>
                SPKLU
              </Text>
            </Pressable>
            <Pressable style={styles.circleBtn} onPress={recenter}>
              <Crosshair size={19} color={colors.primary} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Bottom Sheet (Referensi Layar 3) */}
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.handle} />

        {mode === 'trip' && activeOrder ? (
          <View style={styles.sheetBody}>
            <View style={styles.zoneHeaderRow}>
              <View style={[styles.zoneBadge, { backgroundColor: zoneColors.bg }]}>
                {zoneStatus.inside ? (
                  <ShieldCheck size={14} color={zoneColors.fg} />
                ) : (
                  <ShieldAlert size={14} color={zoneColors.fg} />
                )}
                <Text style={[styles.zoneBadgeText, { color: zoneColors.fg }]}>
                  {zoneStatus.label}
                </Text>
              </View>
              <Text style={styles.distanceText}>
                {zoneStatus.inside
                  ? `±${zoneStatus.distanceToBorderKm.toFixed(1)} km dari batas`
                  : `±${zoneStatus.distanceToBorderKm.toFixed(1)} km di luar batas`}
              </Text>
            </View>

            <Text style={styles.sheetTitle}>{activeOrder.vehicle}</Text>
            <Text style={styles.sheetSub}>
              ID Sewa {activeOrder.code} • Plat {activeOrder.plate} • Hanya posisi Anda yang terlihat di peta
            </Text>

            <View style={styles.actionRow}>
              <Pressable
                style={styles.secondaryAction}
                onPress={handleManualPing}
                disabled={pinging}
              >
                {pinging ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Navigation size={16} color={colors.primary} />
                )}
                <Text style={styles.secondaryActionText}>Perbarui Posisi</Text>
              </Pressable>

              <Pressable style={styles.primaryAction} onPress={handleChatMitra}>
                <MessageCircle size={16} color={colors.text.white} />
                <Text style={styles.primaryActionText}>Chat Mitra</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.sheetBody}>
            <Text style={styles.sheetTitle}>Mau sewa mode apa?</Text>
            <Text style={styles.sheetSub}>
              Batas operasional di peta mencakup seluruh wilayah Kota Palembang.
            </Text>

            <View style={styles.rentalTypeRow}>
              <Pressable
                style={[
                  styles.rentalTypeCard,
                  rentalType === 'Lepas Kunci' && styles.rentalTypeCardActive,
                ]}
                onPress={() => setRentalType('Lepas Kunci')}
              >
                <Car
                  size={18}
                  color={rentalType === 'Lepas Kunci' ? colors.primary : colors.text.secondary}
                />
                <Text
                  style={[
                    styles.rentalTypeText,
                    rentalType === 'Lepas Kunci' && styles.rentalTypeTextActive,
                  ]}
                >
                  Lepas Kunci
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.rentalTypeCard,
                  rentalType === 'Dengan Sopir' && styles.rentalTypeCardActive,
                ]}
                onPress={() => setRentalType('Dengan Sopir')}
              >
                <Users
                  size={18}
                  color={rentalType === 'Dengan Sopir' ? colors.primary : colors.text.secondary}
                />
                <Text
                  style={[
                    styles.rentalTypeText,
                    rentalType === 'Dengan Sopir' && styles.rentalTypeTextActive,
                  ]}
                >
                  Dengan Sopir
                </Text>
              </Pressable>
            </View>

            {selectedStation ? (
              <View style={styles.spkluCard}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.selectedMitraName} numberOfLines={1}>
                    {selectedStation.name}
                  </Text>
                  <Text style={styles.selectedMitraMeta} numberOfLines={2}>
                    {selectedStation.address}
                  </Text>
                  <Text style={[styles.selectedMitraMeta, { color: colors.success }]}>
                    {selectedStation.connectors.join(' • ')}
                    {selectedStation.maxPowerKw ? ` • Max ${selectedStation.maxPowerKw} kW` : ''}
                  </Text>
                </View>
                <View style={{ gap: 6 }}>
                  <Pressable
                    style={styles.spkluActionBtn}
                    onPress={() =>
                      void Linking.openURL(
                        `https://www.google.com/maps/search/?api=1&query=${selectedStation.latitude},${selectedStation.longitude}`
                      )
                    }
                  >
                    <Text style={styles.mitraOpenText}>Rute</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.spkluActionBtn, { backgroundColor: colors.success }]}
                    onPress={() => void openPlnMobileOrSpkluGuide(selectedStation.externalUrl)}
                  >
                    <Text style={styles.mitraOpenText}>PLN</Text>
                  </Pressable>
                </View>
              </View>
            ) : selectedMitra ? (
              <Pressable
                style={styles.selectedMitraCard}
                onPress={() => navigation.navigate('MitraProfile', { id: selectedMitra.id })}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.selectedMitraName} numberOfLines={1}>
                    {selectedMitra.name}
                  </Text>
                  <Text style={styles.selectedMitraMeta} numberOfLines={1}>
                    {selectedMitra.distance || 'Palembang'} • {selectedMitra.units} unit
                  </Text>
                </View>
                <View style={styles.mitraOpenPill}>
                  <Text style={styles.mitraOpenText}>Lihat</Text>
                </View>
              </Pressable>
            ) : (
              <Pressable
                style={styles.primaryActionFull}
                onPress={() => navigation.navigate('SearchResults')}
              >
                <Text style={styles.primaryActionText}>Jelajahi Kendaraan di Palembang</Text>
              </Pressable>
            )}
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
  zoneTitlePill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  zoneTitleText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.text.primary,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  modeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  modeBtnActive: {
    backgroundColor: colors.primary,
  },
  modeText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    color: colors.text.secondary,
  },
  modeTextActive: {
    color: colors.text.white,
  },
  pinBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  pinBubbleActive: {
    backgroundColor: colors.primary,
  },
  pinLabel: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 11,
    color: colors.primary,
    maxWidth: 90,
  },
  pinLabelActive: {
    color: colors.text.white,
  },
  myTripPinWrap: {
    alignItems: 'center',
    gap: 4,
  },
  myTripPinHalo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  myTripPinCore: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.text.white,
  },
  myTripCodeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  myTripCodeText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 10,
    color: colors.text.white,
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
  sheetBody: {
    gap: 10,
  },
  zoneHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  zoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  zoneBadgeText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 11,
  },
  distanceText: {
    ...typography.caption,
    color: colors.text.muted,
    fontFamily: 'Manrope_700Bold',
  },
  sheetTitle: {
    ...typography.h3,
    fontSize: 19,
  },
  sheetSub: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 17,
  },
  rentalTypeRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: 4,
  },
  rentalTypeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  rentalTypeCardActive: {
    backgroundColor: colors.secondaryButton,
    borderColor: colors.primary,
  },
  rentalTypeText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 13,
    color: colors.text.secondary,
  },
  rentalTypeTextActive: {
    fontFamily: 'Manrope_800ExtraBold',
    color: colors.primary,
  },
  selectedMitraCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.stroke,
    marginTop: 4,
  },
  selectedMitraName: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 14,
    color: colors.text.primary,
  },
  selectedMitraMeta: {
    ...typography.caption,
    color: colors.text.muted,
  },
  mitraOpenPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  mitraOpenText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.text.white,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: 4,
  },
  secondaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
  },
  secondaryActionText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 13,
    color: colors.primary,
  },
  primaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  primaryActionFull: {
    paddingVertical: 15,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryActionText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 13,
    color: colors.text.white,
  },
  spkluPin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.success,
    borderWidth: 1.5,
    borderColor: colors.text.white,
  },
  spkluPinActive: {
    backgroundColor: colors.primary,
  },
  spkluPinText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 10,
    color: colors.text.white,
  },
  spkluToggleBtn: {
    height: 42,
    paddingHorizontal: 11,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  spkluToggleBtnActive: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  spkluToggleText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 11,
    color: colors.success,
  },
  spkluCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: 'rgba(31, 122, 77, 0.08)',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(31, 122, 77, 0.25)',
    marginTop: 4,
  },
  spkluActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
});
