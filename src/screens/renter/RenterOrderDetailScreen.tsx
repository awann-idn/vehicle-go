import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  BatteryCharging,
  Calendar,
  Car,
  CreditCard,
  ExternalLink,
  MapPin,
  MessageCircle,
  User,
  Zap,
} from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Card } from '../../components/Card';
import { StatusBadge } from '../../components/StatusBadge';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { formatRupiah } from '../../lib/formatters';
import { formatChargingConnectors, openPlnMobileOrSpkluGuide } from '../../lib/ev';
import { useOrder, useUpdateOrderStatus } from '../../hooks/useOrders';
import { useVehicle } from '../../hooks/useVehicles';
import { getOrCreateChat } from '../../api/chat';
import { useAuth } from '../../features/auth/useAuth';
import { useMarkLinkRead } from '../../hooks/useNotifications';
import { useReviewedOrderIds } from '../../hooks/useReviews';

type Props = NativeStackScreenProps<RootStackParamList, 'RenterOrderDetail'>;

export default function RenterOrderDetailScreen({ navigation, route }: Props) {
  const { data: order, isLoading } = useOrder(route.params.id);
  const { data: vehicle } = useVehicle(order?.vehicleId ?? '');
  const updateStatus = useUpdateOrderStatus();
  const { user } = useAuth();
  const { data: reviewedOrderIds = [] } = useReviewedOrderIds(user?.id);
  const alreadyReviewed = order ? reviewedOrderIds.includes(order.id) : false;
  const markLinkRead = useMarkLinkRead();
  const markLink = markLinkRead.mutate;
  React.useEffect(() => {
    if (order?.id) markLink({ linkType: 'order', linkId: order.id });
  }, [order?.id, markLink]);
  const canCancel = order?.status === 'Belum Bayar';
  const [cancelling, setCancelling] = useState(false);

  if (isLoading || !order) {
    return (
      <Screen>
        <AppHeader title="Rincian Pesanan" onBack={() => navigation.goBack()} />
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
      </Screen>
    );
  }

  const handleCancelOrder = () => {
    Alert.alert(
      'Batalkan Pesanan',
      'Apakah Anda yakin ingin membatalkan pesanan ini?',
      [
        { text: 'Tidak', style: 'cancel' },
        {
          text: 'Ya, Batalkan',
          style: 'destructive',
          onPress: async () => {
            setCancelling(true);
            try {
              await updateStatus.mutateAsync({ id: order.id, status: 'dibatalkan' });
              Alert.alert('Pesanan Dibatalkan', 'Pesanan Anda telah berhasil dibatalkan.');
            } catch (error) {
              Alert.alert('Gagal membatalkan', error instanceof Error ? error.message : 'Silakan coba lagi.');
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  const getTone = (status: string) => {
    if (status === 'Selesai') return 'success';
    if (status === 'Berlangsung') return 'neutral';
    if (status === 'Dibatalkan') return 'danger';
    return 'warning';
  };

  return (
    <Screen scroll>
      <AppHeader title="Rincian Pesanan" onBack={() => navigation.goBack()} />

      <View style={styles.codeRow}>
        <Text style={styles.code}>{order.code}</Text>
        <StatusBadge label={order.status} tone={getTone(order.status)} />
      </View>

      <Card style={styles.card}>
        <Row icon={Car} label="Kendaraan" value={`${order.vehicle} • ${order.plate}`} />
        <Row icon={Calendar} label="Periode" value={`${order.start} – ${order.end} (${order.days} hari)`} />
        <Row icon={CreditCard} label="Pembayaran" value={order.payment} />
        <Row icon={User} label="Mitra" value={order.mitraName || 'Nama mitra belum tersedia'} />
      </Card>

      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>TOTAL PEMBAYARAN</Text>
        <Text style={styles.totalValue}>{formatRupiah(order.total)}</Text>
      </View>

      {vehicle?.powertrain === 'ev' ? (
        <Card style={styles.evCard}>
          <Row
            icon={Zap}
            label="Unit EV & Konektor"
            value={`${formatChargingConnectors(vehicle.chargingConnectors)} • ${
              vehicle.hasPortableCharger ? 'Ada Portable Charger' : 'Tanpa Portable Charger'
            }`}
          />
          <Row
            icon={BatteryCharging}
            label="Ketentuan Baterai"
            value={`Min. kembali ${
              order.requiredReturnSocPercent ?? vehicle.minReturnSocPercent ?? 30
            }% • Deposit ${formatRupiah(order.deposit ?? 0)}${
              (order.batteryRechargeFee ?? 0) > 0
                ? ` • Biaya isi ulang ${formatRupiah(order.batteryRechargeFee ?? 0)}`
                : ''
            }`}
          />
          {order.status === 'Berlangsung' ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: 12,
                  backgroundColor: colors.primary,
                }}
                onPress={() => void openPlnMobileOrSpkluGuide()}
              >
                <ExternalLink size={14} color={colors.text.white} />
                <Text style={{ ...typography.caption, fontWeight: '700', color: colors.text.white }}>
                  PLN Mobile
                </Text>
              </Pressable>
              <Pressable
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: 12,
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.stroke,
                }}
                onPress={() =>
                  navigation.navigate('RenterMap', { mode: 'discovery', showSpklu: true })
                }
              >
                <MapPin size={14} color={colors.primary} />
                <Text style={{ ...typography.caption, fontWeight: '700', color: colors.primary }}>
                  Peta SPKLU
                </Text>
              </Pressable>
            </View>
          ) : null}
        </Card>
      ) : null}

      <View style={styles.actions}>
        {canCancel ? (
          <>
            <PrimaryButton
              label={order.status === 'Menunggu Konfirmasi' ? 'Menunggu Konfirmasi Mitra' : 'Bayar Sekarang'}
              disabled={order.status === 'Menunggu Konfirmasi'}
              onPress={() => {
                if (order.status === 'Menunggu Konfirmasi') return;
                navigation.navigate('BookingPayment', {
                  vehicleId: order.vehicleId ?? '',
                  orderId: order.id,
                  total: order.total,
                });
              }}
            />
            <PrimaryButton
              label="Batalkan Pesanan"
              variant="secondary"
              loading={cancelling}
              onPress={handleCancelOrder}
            />
          </>
        ) : null}

        {order.status === 'Menunggu Konfirmasi' ? (
          <PrimaryButton
            label="Lihat Status Pembayaran"
            variant="secondary"
            onPress={() =>
              navigation.navigate('BookingPayment', {
                vehicleId: order.vehicleId ?? '',
                orderId: order.id,
                total: order.total,
              })
            }
          />
        ) : null}

        {order.status === 'Denda' ? (
          <PrimaryButton
            label="Bayar Denda"
            onPress={() =>
              Alert.alert(
                'Pembayaran denda',
                'Pembayaran denda eksternal belum tersedia. Hubungi mitra untuk konfirmasi manual.',
                [{ text: 'Tutup' }]
              )
            }
          />
        ) : null}

        {order.status === 'Berlangsung' ? (
          <>
            <PrimaryButton
              label="Pantau Peta Zona Palembang"
              variant="secondary"
              onPress={() =>
                navigation.navigate('RenterMap', { mode: 'trip', orderId: order.id })
              }
            />
            <PrimaryButton
              label="Akhiri Pemakaian"
              onPress={() => navigation.navigate('Inspection', { id: order.id })}
            />
          </>
        ) : null}

        {order.status === 'Selesai' ? (
          alreadyReviewed ? (
            <PrimaryButton
              label="Selesai Dinilai"
              variant="secondary"
              disabled
              onPress={() => {}}
            />
          ) : (
            <PrimaryButton
              label="Beri Rating"
              onPress={() => navigation.navigate('Rating', { id: order.id })}
            />
          )
        ) : null}

        <PrimaryButton
          label="Hubungi Mitra"
          variant="secondary"
          onPress={async () => {
            if (!user || !order?.mitraId) return;
            try {
              const chat = await getOrCreateChat(order.id, user.id, order.mitraId);
              navigation.navigate('ChatDetail', { id: chat.id });
            } catch (error) {
              Alert.alert('Chat tidak tersedia', error instanceof Error ? error.message : 'Coba lagi.');
            }
          }}
        />
      </View>

      <View style={styles.chatHint}>
        <MessageCircle size={16} color={colors.text.muted} />
        <Text style={styles.chatText}>Butuh bantuan? Hubungi mitra melalui chat aplikasi.</Text>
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
});
