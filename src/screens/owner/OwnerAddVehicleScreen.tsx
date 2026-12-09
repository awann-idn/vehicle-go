import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Camera, CheckCircle2 } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { TextField } from '../../components/TextField';
import { SegmentedTabs } from '../../components/SegmentedTabs';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useCreateVehicle, useUpdateVehicle, useVehicle, useVehiclePhotos } from '../../hooks/useVehicles';
import { saveVehiclePhoto } from '../../api/vehicles';
import { useAuth } from '../../features/auth/useAuth';
import { pickAndCompressImage, uploadDocument } from '../../lib/storage';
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
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState<Record<string, string>>({});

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

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        plate: plate.trim().toUpperCase(),
        year: parsedYear,
        price_per_day: parsedPrice,
        transmission,
        vehicle_type: (vehicleType === 'Motor' ? 'motor' : 'mobil') as 'mobil' | 'motor',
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
                }
              : {
                  name: '',
                  plate: '',
                  year: '',
                  pricePerDay: '',
                  transmission: 'Matic',
                  vehicleType: 'Mobil',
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
});
