import React from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  BatteryCharging,
  Calendar,
  Car,
  CreditCard,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  User,
  Zap,
} from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Card } from '../../components/Card';
import { StatusBadge } from '../../components/StatusBadge';
import { VehigoMap, VehigoMarker, VehigoPolygon } from '../../components/VehigoMapView';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { formatRupiah } from '../../lib/formatters';
import { useOrder, useUpdateOrderStatus } from '../../hooks/useOrders';
import { useAuth } from '../../features/auth/useAuth';
import { useMarkLinkRead } from '../../hooks/useNotifications';
import { useMitraFleetLocations } from '../../hooks/useTracking';
import { PALEMBANG_CENTER, PALEMBANG_POLYGON } from '../../lib/geofence';
import { getOrCreateChat } from '../../api/chat';
import { fetchInspectionByOrderId } from '../../api/inspections';
import { useVehicle, useVehiclePhotos } from '../../hooks/useVehicles';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerOrderDetail'>;

export default function OwnerOrderDetailScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const markLinkRead = useMarkLinkRead();
  const markLink = markLinkRead.mutate;
  const { data: order, isLoading } = useOrder(route.params.id);
  const { data: vehicle } = useVehicle(order?.vehicleId ?? '');
  const { data: fleetLocations = [] } = useMitraFleetLocations(user?.id);
  const liveLocation = fleetLocations.find((loc) => loc.orderId === route.params.id);
  const { data: beforePhotos = [] } = useVehiclePhotos(order?.vehicleId ?? '');
  const { data: inspection } = useQuery({
    queryKey: ['inspection', route.params.id],
    queryFn: () => fetchInspectionByOrderId(route.params.id),
    enabled: !!route.params.id,
  });
  React.useEffect(() => {
    if (order?.id) markLink({ linkType: 'order', linkId: order.id });
  }, [order?.id, markLink]);
  const updateStatus = useUpdateOrderStatus();

  const openChat = async () => {
    if (!user || !order?.renterId || !order?.mitraId) {
      Alert.alert('Chat tidak tersedia', 'Data pesanan belum lengkap untuk membuka percakapan.');
      return;
    }
    try {
      const chat = await getOrCreateChat(order.id, order.renterId, order.mitraId);
      navigation.navigate('OwnerChatDetail', { id: chat.id });
    } catch (error) {
      Alert.alert('Chat tidak tersedia', error instanceof Error ? error.message : 'Coba lagi.');
    }
  };

  if (isLoading || !order) {
    return (
      <Screen>
        <AppHeader title="Detail Pesanan" onBack={() => navigation.goBack()} />
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
      </Screen>
    );
  }

  const nextStatus =
    order.status === 'Belum Bayar' || order.status === 'Menunggu Konfirmasi'
      ? ('berlangsung' as const)
      : order.status === 'Berlangsung' || order.status === 'Denda'
        ? ('selesai' as const)
        : null;
  const actionLabel =
    nextStatus === 'berlangsung' ? 'Konfirmasi Pesanan' : 'Selesaikan Pesanan';

  const handleConfirm = () => {
    if (!nextStatus) return;
    updateStatus.mutate(
      { id: order.id, status: nextStatus },
      {
        onSuccess: () => {
          Alert.alert(
            'Sukses',
            nextStatus === 'berlangsung' ? 'Pesanan berhasil dikonfirmasi.' : 'Pesanan berhasil diselesaikan.'
          );
          navigation.goBack();
        },
        onError: (err) => {
          Alert.alert('Error', err.message);
        },
      }
    );
  };

  const handleReject = () => {
    Alert.alert(
      'Tolak Pesanan',
      'Apakah Anda yakin ingin menolak pesanan ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Tolak Pesanan',
          style: 'destructive',
          onPress: () => {
            updateStatus.mutate(
              { id: order.id, status: 'dibatalkan' },
              {
                onSuccess: () => {
                  Alert.alert('Sukses', 'Pesanan telah ditolak.');
                  navigation.goBack();
                },
                onError: (err) => {
                  Alert.alert('Error', err.message);
                },
              }
            );
          },
        },
      ]
    );
  };

  return (
    <Screen scroll>
      <AppHeader title="Detail Pesanan" onBack={() => navigation.goBack()} />

      <View style={styles.codeRow}>
        <Text style={styles.code}>{order.code}</Text>
        <StatusBadge
          label={order.status}
          tone={
            order.status === 'Selesai'
              ? 'success'
              : order.status === 'Berlangsung'
                ? 'neutral'
                : order.status === 'Dibatalkan'
                  ? 'danger'
                  : 'warning'
          }
        />
      </View>

      {inspection && inspection.photoUrls.length > 0 ? (
        <Card style={{ marginTop: spacing.base, gap: spacing.sm }}>
          <Text style={{ ...typography.label, color: colors.primary }}>
            PERBANDINGAN KONDISI (SEBELUM VS SESUDAH)
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ ...typography.caption, fontWeight: '700', color: colors.text.secondary }}>
                SEBELUM (Foto Awal)
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {beforePhotos.filter((p) => !!p.url).map((p) => (
                  <Image
                    key={p.id}
                    source={{ uri: p.url ?? undefined }}
                    style={{ width: 100, height: 76, borderRadius: 8, backgroundColor: colors.card }}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ ...typography.caption, fontWeight: '700', color: colors.primary }}>
                SESUDAH ({inspection.photoUrls.length} foto)
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {inspection.photoUrls.map((url, idx) => (
                  <Image
                    key={`${inspection.id}-${idx}`}
                    source={{ uri: url }}
                    style={{ width: 100, height: 76, borderRadius: 8, backgroundColor: colors.card }}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>
            </View>
          </View>
          {inspection.findings.map((f) => (
            <Text key={f.label} style={{ ...typography.caption, color: colors.text.secondary }}>
              • {f.label}: {f.value}
            </Text>
          ))}
        </Card>
      ) : null}

      <Card style={styles.card}>
        <Row icon={User} label="Penyewa" value={order.renter} />
        <Row icon={Phone} label="Kontak" value={order.phone} />
        <Row icon={Car} label="Kendaraan" value={`${order.vehicle} • ${order.plate}`} />
        <Row icon={Calendar} label="Periode" value={`${order.start} – ${order.end} (${order.days} hari)`} />
        <Row icon={CreditCard} label="Pembayaran" value={order.payment} />
      </Card>

      {order.status === 'Berlangsung' ? (
        <Card style={styles.gpsCard}>
          <View style={styles.gpsPreviewWrap}>
            <VehigoMap
              style={styles.gpsPreviewMap}
              initialRegion={{
                latitude: liveLocation?.latitude ?? PALEMBANG_CENTER.latitude,
                longitude: liveLocation?.longitude ?? PALEMBANG_CENTER.longitude,
                latitudeDelta: 0.04,
                longitudeDelta: 0.04,
              }}
            >
              <VehigoPolygon coordinates={PALEMBANG_POLYGON} strokeWidth={2} />
              {liveLocation ? (
                <VehigoMarker
                  coordinate={{
                    latitude: liveLocation.latitude,
                    longitude: liveLocation.longitude,
                  }}
                >
                  <View style={styles.gpsPin}>
                    <Car size={12} color={colors.text.white} />
                    <Text style={styles.gpsPinText}>{order.plate}</Text>
                  </View>
                </VehigoMarker>
              ) : null}
            </VehigoMap>
            <View style={styles.gpsStamp}>
              <Text style={styles.gpsStampText}>
                {liveLocation
                  ? liveLocation.isInsideGeofence
                    ? 'Dalam Zona Palembang'
                    : 'Di Luar Zona Palembang!'
                  : 'Menunggu sinyal GPS penyewa'}
              </Text>
            </View>
          </View>

          <View style={styles.gpsActions}>
            <Pressable
              style={styles.gpsDetailBtn}
              onPress={() => navigation.navigate('OwnerFleetMap', { focusOrderId: order.id })}
            >
              <MapPin size={14} color={colors.text.primary} />
              <Text style={styles.gpsDetailText}>Lihat Lokasi Detail</Text>
            </Pressable>
            <Pressable
              style={styles.gpsNavBtn}
              onPress={() => {
                const lat = liveLocation?.latitude ?? PALEMBANG_CENTER.latitude;
                const lng = liveLocation?.longitude ?? PALEMBANG_CENTER.longitude;
                void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
              }}
            >
              <Navigation size={14} color={colors.text.primary} />
              <Text style={styles.gpsNavText}>Navigasi</Text>
            </Pressable>
          </View>
        </Card>
      ) : null}

      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>TOTAL PESANAN</Text>
        <Text style={styles.totalValue}>{formatRupiah(order.total)}</Text>
      </View>

      {vehicle?.powertrain === 'ev' ? (
        <Card style={styles.evCard}>
          <Row
            icon={Zap}
            label="Info Mobil Listrik (EV)"
            value={`Deposit EV ${formatRupiah(order.deposit ?? 0)} • Min. baterai kembali ${
              order.requiredReturnSocPercent ?? vehicle.minReturnSocPercent ?? 30
            }%`}
          />
          <Row
            icon={BatteryCharging}
            label="Status Baterai Sewa"
            value={`Awal: ${order.startSocPercent ?? '-'}% • Kembali: ${
              order.endSocPercent ?? '-'
            }%${
              (order.batteryRechargeFee ?? 0) > 0
                ? ` • Biaya recharge ${formatRupiah(order.batteryRechargeFee ?? 0)}`
                : ''
            }`}
          />
        </Card>
      ) : null}

      <View style={styles.actions}>
        <PrimaryButton
          label="Hubungi Penyewa"
          variant="secondary"
          onPress={openChat}
        />
        {order.status === 'Belum Bayar' ? (
          <>
            <PrimaryButton
              label="Konfirmasi Pesanan"
              onPress={handleConfirm}
              loading={updateStatus.isPending}
            />
            <PrimaryButton
              label="Tolak Pesanan"
              variant="secondary"
              onPress={handleReject}
              loading={updateStatus.isPending}
            />
          </>
        ) : nextStatus ? (
          <PrimaryButton
            label={actionLabel}
            onPress={handleConfirm}
            loading={updateStatus.isPending}
          />
        ) : null}
      </View>

      <View style={styles.chatHint}>
        <MessageCircle size={16} color={colors.text.muted} />
        <Text style={styles.chatText}>
          Gunakan chat untuk mengirim bukti transfer atau instruksi pengambilan.
        </Text>
      </View>
    </Screen>
  );
}

function Row({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Icon size={18} color={colors.primary} />
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.base,
  },
  code: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.text.muted,
  },
  card: {
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  evCard: {
    gap: spacing.md,
    backgroundColor: colors.surface,
    marginTop: spacing.base,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  rowLabel: {
    ...typography.caption,
    color: colors.text.muted,
  },
  rowValue: {
    ...typography.bodySm,
    fontWeight: '600',
  },
  totalCard: {
    marginTop: spacing.base,
    padding: spacing.base,
    borderRadius: 16,
    backgroundColor: colors.primary,
    gap: 4,
  },
  totalLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.6,
  },
  totalValue: {
    ...typography.h2,
    color: colors.text.white,
  },
  actions: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  chatHint: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
    alignItems: 'flex-start',
  },
  chatText: {
    ...typography.caption,
    flex: 1,
    color: colors.text.muted,
  },
  gpsCard: {
    marginTop: spacing.base,
    gap: spacing.md,
  },
  gpsPreviewWrap: {
    height: 164,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  gpsPreviewMap: {
    width: '100%',
    height: '100%',
  },
  gpsPin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  gpsPinText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 10,
    color: colors.text.white,
  },
  gpsStamp: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
  },
  gpsStampText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    color: colors.text.primary,
  },
  gpsActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gpsDetailBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  gpsDetailText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 12,
    color: colors.text.primary,
  },
  gpsNavBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.secondaryButton,
  },
  gpsNavText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 12,
    color: colors.text.primary,
  },
});
