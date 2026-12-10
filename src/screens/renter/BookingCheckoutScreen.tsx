import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AlertTriangle,
  BatteryCharging,
  CalendarDays,
  Car,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Zap,
} from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Stepper } from '../../components/Stepper';
import { SegmentedTabs } from '../../components/SegmentedTabs';
import { Card } from '../../components/Card';
import { TextField } from '../../components/TextField';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { formatRupiah } from '../../lib/formatters';
import {
  evaluateTripRangeWarning,
  formatChargingConnectors,
  openPlnMobileOrSpkluGuide,
} from '../../lib/ev';
import { useAuth } from '../../features/auth/useAuth';
import { useVehicle } from '../../hooks/useVehicles';
import { useCreateOrder } from '../../hooks/useOrders';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingCheckout'>;

export default function BookingCheckoutScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const { data: vehicle, isLoading: vehicleLoading, isError: vehicleError } = useVehicle(route.params.vehicleId);
  const createOrder = useCreateOrder();
  const [method, setMethod] = useState('Lepas Kunci');
  const [tripDistanceInput, setTripDistanceInput] = useState('');
  const [rangeWarningAck, setRangeWarningAck] = useState(false);

  const [period] = useState(() => {
    const start = route.params.startDate ? new Date(`${route.params.startDate}T00:00:00`) : new Date();
    const end = route.params.endDate ? new Date(`${route.params.endDate}T00:00:00`) : new Date(start);
    if (!route.params.endDate) end.setDate(end.getDate() + 1);
    const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
    const label = (date: Date) =>
      date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    const iso = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate()
      ).padStart(2, '0')}`;
    return {
      start: iso(start),
      end: iso(end),
      days,
      startLabel: label(start),
      endLabel: label(end),
    };
  });

  if (vehicleLoading) {
    return <Screen><Text style={styles.meta}>Memuat kendaraan...</Text></Screen>;
  }

  const canBookEvCharging = vehicle?.powertrain === 'ev' && vehicle?.status === 'Charging';
  if (vehicleError || !vehicle || (vehicle.status !== 'Tersedia' && !canBookEvCharging)) {
    return <Screen><Text style={styles.meta}>Kendaraan sedang tidak tersedia untuk dipesan.</Text></Screen>;
  }

  const isEv = vehicle.powertrain === 'ev';
  const parsedDistance = parseInt(tripDistanceInput.replace(/[^0-9]/g, ''), 10);
  const validDistance = Number.isFinite(parsedDistance) && parsedDistance > 0 ? parsedDistance : null;
  const rangeCheck = isEv
    ? evaluateTripRangeWarning(validDistance, vehicle.estimatedRangeKm)
    : null;
  const needsRangeAck = Boolean(isEv && rangeCheck?.exceedsSafeRange && !rangeWarningAck);

  const subtotal = vehicle.pricePerDay * period.days;
  const driverFee = method === 'Dengan Driver' ? 150000 * period.days : 0;
  const evDeposit = isEv ? Math.max(0, vehicle.evDepositAmount ?? 0) : 0;
  const total = subtotal + driverFee + evDeposit;

  const submit = () => {
    if (!user) {
      Alert.alert('Masuk dulu', 'Silakan masuk untuk melanjutkan pemesanan.');
      return;
    }
    if (needsRangeAck) {
      Alert.alert(
        'Konfirmasi Jarak Tempuh EV',
        'Estimasi perjalanan melebihi 85% daya baterai saat ini. Centang konfirmasi pengisian daya atau sesuaikan jarak tempuh.'
      );
      return;
    }

    createOrder.mutate(
      {
        renter_id: user.id,
        mitra_id: vehicle.mitraId,
        vehicle_id: vehicle.id,
        start_date: period.start,
        end_date: period.end,
        days: period.days,
        daily_price: vehicle.pricePerDay,
        subtotal,
        deposit: evDeposit,
        total,
        payment_method: method,
        notes: method === 'Dengan Driver' ? 'Termasuk Layanan Driver' : 'Lepas Kunci',
        extra_fee: driverFee,
        estimated_trip_distance_km: isEv ? validDistance : undefined,
        range_warning_acknowledged: isEv ? rangeWarningAck : undefined,
      },
      {
        onSuccess: (order) =>
          navigation.navigate('BookingPayment', {
            vehicleId: vehicle.id,
            orderId: order.id,
            total: order.total,
          }),
        onError: (error) => Alert.alert('Gagal membuat pesanan', error.message),
      }
    );
  };

  return (
    <Screen scroll>
      <AppHeader title="Checkout" onBack={() => navigation.goBack()} />
      <Stepper current={2} total={3} labelLeft="CHECKOUT" />

      <Card style={styles.vehicle}>
        <View style={[styles.thumb, { backgroundColor: vehicle.tint }]}>
          <Car size={30} color={colors.primary} />
        </View>
        <View style={styles.vehicleText}>
          <Text style={styles.name}>{vehicle.name}</Text>
          <Text style={styles.meta}>{vehicle.mitra} • Palembang Area</Text>
          <Text style={styles.price}>{formatRupiah(vehicle.pricePerDay)}/hari</Text>
        </View>
      </Card>

      <View style={styles.dateRow}>
        <View style={styles.dateCol}>
          <CalendarDays size={16} color={colors.primary} />
          <Text style={styles.dateLabel}>TANGGAL MULAI</Text>
          <Text style={styles.dateValue}>{period.startLabel}</Text>
        </View>
        <View style={styles.dateCol}>
          <CalendarDays size={16} color={colors.primary} />
          <Text style={styles.dateLabel}>TANGGAL SELESAI</Text>
          <Text style={styles.dateValue}>{period.endLabel}</Text>
        </View>
      </View>

      {canBookEvCharging ? (
        <View style={styles.rangeWarningBox}>
          <Text style={styles.rangeWarningTitle}>
            Unit sedang diisi daya (Charging)
          </Text>
          <Text style={styles.rangeWarningText}>
            Pemesanan untuk hari yang sama selama masa buffer pengisian akan ditolak otomatis.
            Pilih tanggal mulai setelah masa charging selesai.
          </Text>
        </View>
      ) : null}

      <Text style={styles.label}>METODE SEWA</Text>
      <SegmentedTabs options={['Lepas Kunci', 'Dengan Driver']} value={method} onChange={setMethod} />

      {isEv ? (
        <Card style={styles.evBox}>
          <View style={styles.evHeader}>
            <Zap size={16} color={colors.success} />
            <Text style={styles.evTitle}>Informasi & Validasi Mobil Listrik (EV)</Text>
          </View>
          <View style={styles.evSpecRow}>
            <BatteryCharging size={15} color={colors.success} />
            <Text style={styles.evSpecText}>
              Baterai saat ini: {vehicle.batterySocPercent ?? '-'}% • Estimasi jarak{' '}
              {vehicle.estimatedRangeKm ?? '-'} km • Konektor {formatChargingConnectors(vehicle.chargingConnectors)}
            </Text>
          </View>
          <View style={styles.evSpecRow}>
            <Clock size={15} color={colors.primary} />
            <Text style={styles.evSpecText}>
              Buffer pengisian daya antar sewa: {vehicle.chargingBufferHours ?? 2} jam •{' '}
              {vehicle.hasPortableCharger ? 'Portable charger tersedia' : 'Tanpa portable charger'}
            </Text>
          </View>

          <TextField
            label="Estimasi Jarak Perjalanan PP (km) — Opsional"
            placeholder="Contoh: 180"
            keyboardType="number-pad"
            value={tripDistanceInput}
            onChangeText={(txt) => {
              setTripDistanceInput(txt);
              setRangeWarningAck(false);
            }}
          />

          {rangeCheck?.exceedsSafeRange ? (
            <View style={styles.rangeWarningBox}>
              <View style={styles.evSpecRow}>
                <AlertTriangle size={16} color={colors.warning} />
                <Text style={styles.rangeWarningTitle}>
                  Rute melebihi batas aman baterai ({rangeCheck.safeRangeKm} km / 85% range)
                </Text>
              </View>
              <Text style={styles.rangeWarningText}>
                Rencanakan pengisian daya di SPKLU selama perjalanan menggunakan PLN Mobile atau
                titik SPKLU Palembang.
              </Text>
              <View style={styles.rangeQuickActions}>
                <Pressable
                  style={styles.rangeQuickBtn}
                  onPress={() => void openPlnMobileOrSpkluGuide()}
                >
                  <ExternalLink size={13} color={colors.primary} />
                  <Text style={styles.rangeQuickText}>PLN Mobile</Text>
                </Pressable>
                <Pressable
                  style={styles.rangeQuickBtn}
                  onPress={() =>
                    navigation.navigate('RenterMap', { mode: 'discovery', showSpklu: true })
                  }
                >
                  <MapPin size={13} color={colors.primary} />
                  <Text style={styles.rangeQuickText}>Peta SPKLU</Text>
                </Pressable>
              </View>
              <Pressable
                style={styles.ackRow}
                onPress={() => setRangeWarningAck((prev) => !prev)}
              >
                <View style={[styles.ackCheck, rangeWarningAck && styles.ackCheckActive]}>
                  {rangeWarningAck ? <CheckCircle2 size={13} color={colors.text.white} /> : null}
                </View>
                <Text style={styles.ackLabel}>
                  Saya memahami estimasi jarak dan siap mengisi daya di SPKLU bila diperlukan.
                </Text>
              </Pressable>
            </View>
          ) : null}

          <Text style={styles.evRuleHint}>
            Kebijakan pengembalian: minimal baterai kembali {vehicle.minReturnSocPercent ?? 30}%.
            Kekurangan daya dikenakan biaya {formatRupiah(vehicle.rechargeFeePerKwh ?? 3500)}/kWh
            dari deposit baterai.
          </Text>
        </Card>
      ) : null}

      <Card style={styles.summary}>
        <Row label={`Biaya sewa (${period.days} hari)`} value={formatRupiah(subtotal)} />
        {driverFee > 0 ? (
          <Row label={`Layanan Driver (${period.days} hari)`} value={formatRupiah(driverFee)} />
        ) : null}
        {evDeposit > 0 ? (
          <Row label="Deposit Baterai EV (Refundable)" value={formatRupiah(evDeposit)} />
        ) : null}
        <View style={styles.divider} />
        <Row label="Total" value={formatRupiah(total)} bold />
      </Card>

      <PrimaryButton
        label="Lanjut ke Pembayaran"
        onPress={submit}
        disabled={needsRangeAck}
        loading={createOrder.isPending}
      />
    </Screen>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, bold && styles.rowBold]}>{label}</Text>
      <Text style={[styles.rowValue, bold && styles.rowBold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  vehicle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.base,
    backgroundColor: colors.surface,
  },
  thumb: {
    width: 64,
    height: 60,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleText: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...typography.bodySm,
    fontWeight: '700',
  },
  meta: {
    ...typography.caption,
    color: colors.text.muted,
  },
  price: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.secondary,
  },
  dateRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.base,
  },
  dateCol: {
    flex: 1,
    gap: 3,
    padding: spacing.md,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  dateLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.text.muted,
  },
  dateValue: {
    ...typography.bodySm,
    fontWeight: '700',
  },
  label: {
    ...typography.label,
    color: colors.text.secondary,
    marginTop: spacing.lg,
  },
  summary: {
    marginTop: spacing.base,
    gap: spacing.sm,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowLabel: {
    ...typography.bodySm,
    color: colors.text.secondary,
  },
  rowValue: {
    ...typography.bodySm,
  },
  rowBold: {
    fontWeight: '700',
    color: colors.primary,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  evBox: {
    marginTop: spacing.base,
    gap: spacing.sm,
    backgroundColor: colors.surface,
  },
  evHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  evTitle: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.primary,
  },
  evSpecRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  evSpecText: {
    ...typography.caption,
    flex: 1,
    color: colors.text.secondary,
    lineHeight: 17,
  },
  rangeWarningBox: {
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: 'rgba(176, 122, 30, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(176, 122, 30, 0.25)',
    gap: 8,
  },
  rangeWarningTitle: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.warning,
    flex: 1,
  },
  rangeWarningText: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 17,
  },
  rangeQuickActions: {
    flexDirection: 'row',
    gap: 8,
  },
  rangeQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  rangeQuickText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  ackRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 2,
  },
  ackCheck: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  ackCheckActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  ackLabel: {
    ...typography.caption,
    flex: 1,
    color: colors.text.primary,
    lineHeight: 16,
  },
  evRuleHint: {
    ...typography.caption,
    color: colors.text.muted,
    lineHeight: 16,
  },
});
