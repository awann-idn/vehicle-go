import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Car, Fuel, Gauge, RotateCw, Settings2, Users } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Card } from '../../components/Card';
import { StatusBadge } from '../../components/StatusBadge';
import { sort360Photos, Vehicle360Viewer } from '../../components/Vehicle360Viewer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { formatRupiah } from '../../lib/formatters';
import { useVehicle, useVehiclePhotos, useUpdateVehicleStatus } from '../../hooks/useVehicles';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerVehicleDetail'>;

export default function OwnerVehicleDetailScreen({ navigation, route }: Props) {
  const { data: vehicle, isLoading } = useVehicle(route.params.id);
  const { data: photos = [] } = useVehiclePhotos(route.params.id);
  const updateStatusMutation = useUpdateVehicleStatus();
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [viewer360Open, setViewer360Open] = useState(false);

  const validPhotos = useMemo(() => sort360Photos(photos), [photos]);
  const currentPhoto = validPhotos[activePhotoIndex] ?? validPhotos[0];

  if (isLoading || !vehicle) {
    return (
      <Screen>
        <AppHeader title="Detail Kendaraan" onBack={() => navigation.goBack()} />
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
      </Screen>
    );
  }

  const handleToggleStatus = () => {
    const nextStatus =
      vehicle.status === 'Tersedia'
        ? 'maintenance'
        : vehicle.status === 'Maintenance'
          ? 'tersedia'
          : 'tersedia';

    updateStatusMutation.mutate(
      { id: vehicle.id, status: nextStatus },
      {
        onSuccess: () => {
          Alert.alert('Sukses', `Status kendaraan diubah ke ${nextStatus}.`);
        },
        onError: (err) => {
          Alert.alert('Error', err.message);
        },
      }
    );
  };

  return (
    <Screen scroll>
      <AppHeader title="Detail Kendaraan" onBack={() => navigation.goBack()} />

      <View style={[styles.hero, { backgroundColor: vehicle.tint }]}>
        {currentPhoto?.url ? (
          <Image source={{ uri: currentPhoto.url }} style={styles.heroImage} resizeMode="cover" />
        ) : (
          <Car size={90} color={colors.primary} strokeWidth={1.3} />
        )}
        {validPhotos.length > 0 ? (
          <Pressable style={styles.badge360Btn} onPress={() => setViewer360Open(true)}>
            <RotateCw size={13} color={colors.text.white} />
            <Text style={styles.badge360Text}>
              {validPhotos.length >= 5 ? '360° VIEW' : `GALERI (${validPhotos.length})`}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {validPhotos.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbRow}
        >
          {validPhotos.map((photo, idx) => (
            <Pressable
              key={photo.id}
              onPress={() => setActivePhotoIndex(idx)}
              style={[
                styles.thumbItem,
                idx === activePhotoIndex && styles.thumbItemActive,
              ]}
            >
              <Image source={{ uri: photo.url ?? undefined }} style={styles.thumbImg} resizeMode="cover" />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <Vehicle360Viewer
        visible={viewer360Open}
        photos={validPhotos}
        initialIndex={activePhotoIndex}
        onClose={() => setViewer360Open(false)}
      />

      <View style={styles.titleRow}>
        <View style={styles.titleText}>
          <Text style={styles.name}>{vehicle.name}</Text>
          <Text style={styles.plate}>{vehicle.plate}</Text>
        </View>
        <StatusBadge
          label={vehicle.status}
          tone={vehicle.status === 'Tersedia' ? 'success' : vehicle.status === 'Disewa' ? 'warning' : 'danger'}
        />
      </View>

      <Card style={styles.specs}>
        <Spec icon={Settings2} label="Transmisi" value={vehicle.transmission} />
        <Spec icon={Users} label="Kapasitas" value={`${vehicle.seats} kursi`} />
        <Spec icon={Fuel} label="Bahan Bakar" value="Bensin" />
        <Spec icon={Gauge} label="Tahun" value={`${vehicle.year}`} />
      </Card>

      <View style={styles.priceCard}>
        <Text style={styles.priceLabel}>HARGA SEWA</Text>
        <Text style={styles.price}>{formatRupiah(vehicle.pricePerDay)} / hari</Text>
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label={vehicle.status === 'Tersedia' ? 'Set Maintenance' : 'Set Tersedia'}
          variant="secondary"
          onPress={handleToggleStatus}
          loading={updateStatusMutation.isPending}
        />
        <PrimaryButton
          label="Edit Kendaraan"
          onPress={() => navigation.navigate('OwnerAddVehicle', { id: vehicle.id })}
        />
        <PrimaryButton
          label="Kelola Tanggal"
          variant="secondary"
          onPress={() => navigation.navigate('OwnerAvailability', { id: vehicle.id })}
        />
      </View>
    </Screen>
  );
}

function Spec({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.spec}>
      <Icon size={18} color={colors.primary} />
      <Text style={styles.specLabel}>{label}</Text>
      <Text style={styles.specValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    height: 196,
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  badge360Btn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(26, 33, 56, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  badge360Text: {
    ...typography.caption,
    fontWeight: '800',
    color: colors.text.white,
  },
  thumbRow: {
    gap: 8,
    marginBottom: spacing.base,
  },
  thumbItem: {
    width: 64,
    height: 52,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbItemActive: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.base,
  },
  titleText: {
    gap: 2,
  },
  name: {
    ...typography.h3,
  },
  plate: {
    ...typography.caption,
    color: colors.text.muted,
  },
  specs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.base,
    backgroundColor: colors.surface,
  },
  spec: {
    width: '44%',
    gap: 2,
  },
  specLabel: {
    ...typography.caption,
    color: colors.text.muted,
    marginTop: 4,
  },
  specValue: {
    ...typography.bodySm,
    fontWeight: '700',
  },
  priceCard: {
    marginTop: spacing.base,
    padding: spacing.base,
    borderRadius: 16,
    backgroundColor: colors.primary,
    gap: 2,
  },
  priceLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.6,
  },
  price: {
    ...typography.h3,
    color: colors.text.white,
  },
  actions: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
});
