import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Camera, CheckCircle2, Zap } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { TextField } from '../../components/TextField';
import { SegmentedTabs } from '../../components/SegmentedTabs';
import { Card } from '../../components/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useCreateVehicle, useUpdateVehicle, useVehicle, useVehiclePhotos } from '../../hooks/useVehicles';
import { saveVehiclePhoto } from '../../api/vehicles';
import { useAuth } from '../../features/auth/useAuth';
import { pickAndCompressImage, uploadDocument } from '../../lib/storage';
import { EV_CONNECTOR_OPTIONS } from '../../lib/ev';
import { queryClient } from '../../lib/queryClient';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerAddVehicle'>;

const angles = ['Sisi depan', 'Sisi kanan', 'Sisi belakang', 'Sisi kiri', 'Interior'];

type VehicleFormProps = {
  userId: string;
  vehicleId?: string;
  existingPhotos?: Record<string, string>;
  initial: {
    name: string;
    plate: string;
    year: string;
    pricePerDay: string;
    transmission: string;
    vehicleType: 'Mobil' | 'Motor';
    powertrain: 'ice' | 'ev';
    batteryCapacityKwh: string;
    batterySocPercent: string;
    estimatedRangeKm: string;
    luggageLiters: string;
    luggageBags: string;
    chargingConnectors: string[];
    maxAcKw: string;
    maxDcKw: string;
    hasPortableCharger: boolean;
    chargingBufferHours: string;
    minReturnSocPercent: string;
    rechargeFeePerKwh: string;
    evDepositAmount: string;
  };
  onSaved: () => void;
};

function VehicleForm({ userId, vehicleId, existingPhotos = {}, initial, onSaved }: VehicleFormProps) {
  const createVehicleMutation = useCreateVehicle();
  const updateVehicleMutation = useUpdateVehicle();
  const isEdit = !!vehicleId;

  const [name, setName] = useState(initial.name);
  const [plate, setPlate] = useState(initial.plate);
  const [year, setYear] = useState(initial.year);
  const [pricePerDay, setPricePerDay] = useState(initial.pricePerDay);
  const [transmission, setTransmission] = useState(initial.transmission);
  const [vehicleType, setVehicleType] = useState<'Mobil' | 'Motor'>(initial.vehicleType);
  const [powertrain, setPowertrain] = useState<'ice' | 'ev'>(initial.powertrain);
  const [batteryCapacityKwh, setBatteryCapacityKwh] = useState(initial.batteryCapacityKwh);
  const [batterySocPercent, setBatterySocPercent] = useState(initial.batterySocPercent);
  const [estimatedRangeKm, setEstimatedRangeKm] = useState(initial.estimatedRangeKm);
  const [luggageLiters, setLuggageLiters] = useState(initial.luggageLiters);
  const [luggageBags, setLuggageBags] = useState(initial.luggageBags);
  const [chargingConnectors, setChargingConnectors] = useState<string[]>(initial.chargingConnectors);
  const [maxAcKw, setMaxAcKw] = useState(initial.maxAcKw);
  const [maxDcKw, setMaxDcKw] = useState(initial.maxDcKw);
  const [hasPortableCharger, setHasPortableCharger] = useState(initial.hasPortableCharger);
  const [chargingBufferHours, setChargingBufferHours] = useState(initial.chargingBufferHours);
  const [minReturnSocPercent, setMinReturnSocPercent] = useState(initial.minReturnSocPercent);
  const [rechargeFeePerKwh, setRechargeFeePerKwh] = useState(initial.rechargeFeePerKwh);
  const [evDepositAmount, setEvDepositAmount] = useState(initial.evDepositAmount);
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState<Record<string, string>>({});

  const toggleConnector = (conn: string) => {
    setChargingConnectors((prev) =>
      prev.includes(conn)
        ? prev.length > 1
          ? prev.filter((item) => item !== conn)
          : prev
        : [...prev, conn]
    );
  };

  const filledCount = angles.filter((a) => !!(photos[a] || existingPhotos[a])).length;

  const handlePickPhoto = async (angle: string) => {
    try {
      const uri = await pickAndCompressImage([4, 3]);
      if (uri) {
        setPhotos((current) => ({ ...current, [angle]: uri }));
        Alert.alert('Foto dipilih', `Foto ${angle} akan disimpan bersama kendaraan.`);
      }
    } catch (err: any) {
      Alert.alert('Info', err.message);
    }
  };

  const handleSave = async () => {
    const parsedYear = parseInt(year, 10);
    const parsedPrice = parseInt(pricePerDay, 10);
    if (!name.trim() || !plate.trim()) {
      Alert.alert('Perhatian', 'Nama kendaraan dan nomor polisi wajib diisi.');
      return;
    }
    if (!Number.isFinite(parsedYear) || parsedYear < 1900 || parsedYear > new Date().getFullYear() + 1) {
      Alert.alert('Perhatian', 'Tahun kendaraan tidak valid.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      Alert.alert('Perhatian', 'Harga sewa per hari wajib diisi dan lebih dari 0.');
      return;
    }

    const parsedCap = parseFloat(batteryCapacityKwh);
    const parsedSoc = parseInt(batterySocPercent, 10);
    const parsedRange = parseInt(estimatedRangeKm, 10);
    if (powertrain === 'ev') {
      if (!Number.isFinite(parsedCap) || parsedCap <= 0) {
        Alert.alert('Perhatian', 'Kapasitas baterai (kWh) wajib diisi untuk unit EV.');
        return;
      }
      if (!Number.isFinite(parsedSoc) || parsedSoc < 0 || parsedSoc > 100) {
        Alert.alert('Perhatian', 'Sisa baterai saat ini (%) wajib antara 0–100.');
        return;
      }
      if (!Number.isFinite(parsedRange) || parsedRange <= 0) {
        Alert.alert('Perhatian', 'Estimasi jarak tempuh (km) wajib diisi untuk unit EV.');
        return;
      }
    }

    setLoading(true);
    try {
      const evPayload =
        powertrain === 'ev'
          ? {
              powertrain: 'ev' as const,
              battery_capacity_kwh: parsedCap,
              battery_soc_percent: parsedSoc,
              estimated_range_km: parsedRange,
              luggage_capacity_liters: parseInt(luggageLiters, 10) || null,
              luggage_bags: parseInt(luggageBags, 10) || null,
              charging_connectors: chargingConnectors,
              max_ac_kw: parseFloat(maxAcKw) || null,
              max_dc_kw: parseFloat(maxDcKw) || null,
              has_portable_charger: hasPortableCharger,
              charging_buffer_hours: Math.max(0, parseInt(chargingBufferHours, 10) || 2),
              min_return_soc_percent: Math.min(100, Math.max(0, parseInt(minReturnSocPercent, 10) || 30)),
              recharge_fee_per_kwh: Math.max(0, parseInt(rechargeFeePerKwh, 10) || 3500),
              ev_deposit_amount: Math.max(0, parseInt(evDepositAmount, 10) || 0),
            }
          : isEdit && initial.powertrain === 'ev'
            ? { powertrain: 'ice' as const }
            : {};

      const payload = {
        name: name.trim(),
        plate: plate.trim().toUpperCase(),
        year: parsedYear,
        price_per_day: parsedPrice,
        transmission,
        vehicle_type: (vehicleType === 'Motor' ? 'motor' : 'mobil') as 'mobil' | 'motor',
        ...evPayload,
      };
      const savedVehicle = vehicleId
        ? await updateVehicleMutation.mutateAsync({ id: vehicleId, ...payload })
        : await createVehicleMutation.mutateAsync({ mitra_id: userId, ...payload });

      const savedId = vehicleId ?? savedVehicle?.id;
      if (savedId && Object.keys(photos).length > 0) {
        await Promise.all(
          Object.entries(photos).map(async ([angle, uri]) => {
            const upload = await uploadDocument(userId, 'vehicle', uri);
            await saveVehiclePhoto({
              vehicleId: savedId,
              ownerId: userId,
              angle,
              storagePath: upload.path,
            });
          })
        );
        await queryClient.invalidateQueries({ queryKey: ['vehicle-photos', savedId] });
        await queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      }

      onSaved();
      Alert.alert('Sukses', isEdit ? 'Kendaraan berhasil diperbarui!' : 'Kendaraan berhasil ditambahkan!');
    } catch (err: any) {
      Alert.alert('Gagal', err.message || 'Terjadi kesalahan saat menyimpan kendaraan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Text style={styles.subtitle}>
        Lengkapi informasi kendaraan untuk mulai disewakan. Ambil foto sesuai sudut yang
        diminta untuk menghasilkan tampilan 360° kendaraan.
      </Text>

      <View style={styles.form}>
        <TextField
          label="Nama Kendaraan"
          placeholder="Contoh: BMW M4 Competition"
          value={name}
          onChangeText={setName}
        />
        <TextField
          label="Nomor Polisi"
          placeholder="BG 1234 XX"
          autoCapitalize="characters"
          value={plate}
          onChangeText={setPlate}
        />
        <TextField
          label="Tahun"
          placeholder="Contoh: 2023"
          keyboardType="number-pad"
          value={year}
          onChangeText={setYear}
        />
        <TextField
          label="Harga Sewa / Hari"
          placeholder="Contoh: 350000"
          keyboardType="number-pad"
          value={pricePerDay}
          onChangeText={setPricePerDay}
        />

        <Text style={styles.label}>TIPE KENDARAAN</Text>
        <SegmentedTabs
          options={['Mobil', 'Motor']}
          value={vehicleType}
          onChange={(v) => setVehicleType(v as 'Mobil' | 'Motor')}
        />

        <Text style={styles.label}>TRANSMISI</Text>
        <SegmentedTabs options={['Matic', 'Manual']} value={transmission} onChange={setTransmission} />

        <Text style={styles.label}>TENAGA PENGGERAK</Text>
        <SegmentedTabs
          options={['BBM / Konvensional', 'Listrik (EV)']}
          value={powertrain === 'ev' ? 'Listrik (EV)' : 'BBM / Konvensional'}
          onChange={(v) => setPowertrain(v === 'Listrik (EV)' ? 'ev' : 'ice')}
        />

        {powertrain === 'ev' ? (
          <Card style={styles.evFormCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Zap size={16} color={colors.success} />
              <Text style={styles.evFormTitle}>Spesifikasi Mobil Listrik (EV)</Text>
            </View>
            <TextField
              label="Kapasitas Baterai (kWh)"
              placeholder="Contoh: 72.6"
              keyboardType="decimal-pad"
              value={batteryCapacityKwh}
              onChangeText={setBatteryCapacityKwh}
            />
            <View style={styles.evSplitRow}>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Baterai Saat Ini (%)"
                  placeholder="Contoh: 88"
                  keyboardType="number-pad"
                  value={batterySocPercent}
                  onChangeText={setBatterySocPercent}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Estimasi Jarak (km)"
                  placeholder="Contoh: 410"
                  keyboardType="number-pad"
                  value={estimatedRangeKm}
                  onChangeText={setEstimatedRangeKm}
                />
              </View>
            </View>

            <View style={styles.evSplitRow}>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Bagasi (Liter)"
                  placeholder="Contoh: 527"
                  keyboardType="number-pad"
                  value={luggageLiters}
                  onChangeText={setLuggageLiters}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Muat Koper"
                  placeholder="Contoh: 4"
                  keyboardType="number-pad"
                  value={luggageBags}
                  onChangeText={setLuggageBags}
                />
              </View>
            </View>

            <Text style={styles.label}>TIPE KONEKTOR PENGISIAN</Text>
            <View style={styles.connectorChips}>
              {EV_CONNECTOR_OPTIONS.map((conn) => {
                const active = chargingConnectors.includes(conn);
                return (
                  <Pressable
                    key={conn}
                    style={[styles.connectorChip, active && styles.connectorChipActive]}
                    onPress={() => toggleConnector(conn)}
                  >
                    <Text style={[styles.connectorText, active && styles.connectorTextActive]}>
                      {conn}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.evSplitRow}>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Max Daya AC (kW)"
                  placeholder="11"
                  keyboardType="decimal-pad"
                  value={maxAcKw}
                  onChangeText={setMaxAcKw}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Max Daya DC (kW)"
                  placeholder="220"
                  keyboardType="decimal-pad"
                  value={maxDcKw}
                  onChangeText={setMaxDcKw}
                />
              </View>
            </View>

            <Pressable
              style={styles.portableRow}
              onPress={() => setHasPortableCharger((prev) => !prev)}
            >
              <View style={[styles.portableBox, hasPortableCharger && styles.portableBoxActive]}>
                {hasPortableCharger ? <CheckCircle2 size={14} color={colors.text.white} /> : null}
              </View>
              <Text style={styles.portableLabel}>
                Unit dilengkapi kabel Portable Charger bawaan
              </Text>
            </Pressable>

            <View style={styles.evSplitRow}>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Buffer Charging (Jam)"
                  placeholder="2"
                  keyboardType="number-pad"
                  value={chargingBufferHours}
                  onChangeText={setChargingBufferHours}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Min. Baterai Kembali (%)"
                  placeholder="30"
                  keyboardType="number-pad"
                  value={minReturnSocPercent}
                  onChangeText={setMinReturnSocPercent}
                />
              </View>
            </View>

            <View style={styles.evSplitRow}>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Tarif Recharge / kWh"
                  placeholder="3500"
                  keyboardType="number-pad"
                  value={rechargeFeePerKwh}
                  onChangeText={setRechargeFeePerKwh}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Deposit EV (Rp)"
                  placeholder="200000"
                  keyboardType="number-pad"
                  value={evDepositAmount}
                  onChangeText={setEvDepositAmount}
                />
              </View>
            </View>
          </Card>
        ) : null}

        <View style={styles.photoHeaderRow}>
          <Text style={styles.label}>FOTO 360°</Text>
          <Text style={styles.photoCounter}>{filledCount}/5 sudut terisi</Text>
        </View>
        <View style={styles.angles}>
          {angles.map((angle) => {
            const previewUri = photos[angle] || existingPhotos[angle];
            return (
              <Pressable
                key={angle}
                style={[styles.angle, previewUri && styles.angleFilled]}
                onPress={() => handlePickPhoto(angle)}
              >
                {previewUri ? (
                  <>
                    <Image source={{ uri: previewUri }} style={styles.angleThumb} resizeMode="cover" />
                    <View style={styles.angleDoneBadge}>
                      <CheckCircle2 size={12} color={colors.text.white} />
                    </View>
                    <View style={styles.angleLabelBar}>
                      <Text style={styles.angleLabelBarText} numberOfLines={1}>{angle}</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <Camera size={20} color={colors.primary} />
                    <Text style={styles.angleText} numberOfLines={1}>{angle}</Text>
                  </>
                )}
              </Pressable>
            );
          })}
        </View>

        <PrimaryButton
          label={isEdit ? 'Simpan Perubahan' : 'Simpan Kendaraan'}
          onPress={handleSave}
          loading={loading || createVehicleMutation.isPending || updateVehicleMutation.isPending}
        />
      </View>
    </>
  );
}

export default function OwnerAddVehicleScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const vehicleId = route.params?.id;
  const { data: existingVehicle } = useVehicle(vehicleId ?? '');
  const { data: remotePhotos = [] } = useVehiclePhotos(vehicleId ?? '');
  const existingPhotosMap: Record<string, string> = {};
  remotePhotos.forEach((p) => {
    if (p.url) existingPhotosMap[p.angle] = p.url;
  });

  return (
    <Screen scroll>
      <AppHeader
        title={vehicleId ? 'Ubah Kendaraan' : 'Tambah Kendaraan'}
        onBack={() => navigation.goBack()}
      />

      {vehicleId && !existingVehicle ? (
        <Text style={styles.subtitle}>Memuat data kendaraan...</Text>
      ) : user ? (
        <VehicleForm
          key={existingVehicle?.id ?? 'new'}
          userId={user.id}
          vehicleId={vehicleId}
          existingPhotos={existingPhotosMap}
          initial={
            existingVehicle
              ? {
                  name: existingVehicle.name,
                  plate: existingVehicle.plate,
                  year: String(existingVehicle.year),
                  pricePerDay: String(existingVehicle.pricePerDay),
                  transmission: existingVehicle.transmission,
                  vehicleType: existingVehicle.vehicleType,
                  powertrain: existingVehicle.powertrain === 'ev' ? 'ev' : 'ice',
                  batteryCapacityKwh:
                    existingVehicle.batteryCapacityKwh != null
                      ? String(existingVehicle.batteryCapacityKwh)
                      : '',
                  batterySocPercent:
                    existingVehicle.batterySocPercent != null
                      ? String(existingVehicle.batterySocPercent)
                      : '',
                  estimatedRangeKm:
                    existingVehicle.estimatedRangeKm != null
                      ? String(existingVehicle.estimatedRangeKm)
                      : '',
                  luggageLiters:
                    existingVehicle.luggageCapacityLiters != null
                      ? String(existingVehicle.luggageCapacityLiters)
                      : '',
                  luggageBags:
                    existingVehicle.luggageBags != null
                      ? String(existingVehicle.luggageBags)
                      : '',
                  chargingConnectors:
                    existingVehicle.chargingConnectors && existingVehicle.chargingConnectors.length > 0
                      ? existingVehicle.chargingConnectors
                      : ['AC Type 2'],
                  maxAcKw: existingVehicle.maxAcKw != null ? String(existingVehicle.maxAcKw) : '',
                  maxDcKw: existingVehicle.maxDcKw != null ? String(existingVehicle.maxDcKw) : '',
                  hasPortableCharger: Boolean(existingVehicle.hasPortableCharger),
                  chargingBufferHours: String(existingVehicle.chargingBufferHours ?? 2),
                  minReturnSocPercent: String(existingVehicle.minReturnSocPercent ?? 30),
                  rechargeFeePerKwh: String(existingVehicle.rechargeFeePerKwh ?? 3500),
                  evDepositAmount: String(existingVehicle.evDepositAmount ?? 0),
                }
              : {
                  name: '',
                  plate: '',
                  year: '',
                  pricePerDay: '',
                  transmission: 'Matic',
                  vehicleType: 'Mobil',
                  powertrain: 'ice',
                  batteryCapacityKwh: '',
                  batterySocPercent: '85',
                  estimatedRangeKm: '',
                  luggageLiters: '',
                  luggageBags: '',
                  chargingConnectors: ['AC Type 2', 'DC CCS2'],
                  maxAcKw: '7',
                  maxDcKw: '',
                  hasPortableCharger: true,
                  chargingBufferHours: '2',
                  minReturnSocPercent: '30',
                  rechargeFeePerKwh: '3500',
                  evDepositAmount: '200000',
                }
          }
          onSaved={() => navigation.goBack()}
        />
      ) : (
        <Text style={styles.subtitle}>Anda harus login terlebih dahulu.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    ...typography.bodySm,
    color: colors.text.secondary,
    marginBottom: spacing.base,
  },
  form: {
    gap: spacing.base,
  },
  label: {
    ...typography.label,
    color: colors.text.secondary,
  },
  angles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  angle: {
    width: '47%',
    height: 90,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surface,
  },
  angleText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  photoHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  photoCounter: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  angleFilled: {
    borderStyle: 'solid',
    borderColor: colors.primary,
    overflow: 'hidden',
    padding: 0,
    position: 'relative',
  },
  angleThumb: {
    width: '100%',
    height: '100%',
  },
  angleDoneBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  angleLabelBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(26, 33, 56, 0.75)',
    paddingVertical: 4,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  angleLabelBarText: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: colors.text.white,
  },
  evFormCard: {
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  evFormTitle: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.primary,
  },
  evSplitRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  connectorChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  connectorChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  connectorChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  connectorText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.text.secondary,
  },
  connectorTextActive: {
    color: colors.text.white,
  },
  portableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  portableBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portableBoxActive: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  portableLabel: {
    ...typography.caption,
    flex: 1,
    color: colors.text.primary,
  },
});
