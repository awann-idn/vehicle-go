import React, { useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  BatteryCharging,
  Box,
  Briefcase,
  Clock,
  ExternalLink,
  MapPin,
  PlugZap,
  RotateCw,
  Settings2,
  ShieldCheck,
  Star,
  Users,
  Zap,
} from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Card } from '../../components/Card';
import { Vehicle360Viewer } from '../../components/Vehicle360Viewer';
import { Vehicle3DViewer } from '../../components/Vehicle3DViewer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { formatRupiah } from '../../lib/formatters';
import {
  formatBatteryUpdatedLabel,
  formatChargingConnectors,
  openPlnMobileOrSpkluGuide,
} from '../../lib/ev';
import { getDemoVehicleMedia } from '../../lib/demoVehicleMedia';
import { useVehicle, useVehicleGallery } from '../../hooks/useVehicles';
import { useReviews } from '../../hooks/useReviews';

type Props = NativeStackScreenProps<RootStackParamList, 'VehicleDetail'>;

export default function VehicleDetailScreen({ navigation, route }: Props) {
  const { data: vehicle, isLoading } = useVehicle(route.params.id);
  const { data: reviews = [] } = useReviews('vehicle', route.params.id);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [viewer360Open, setViewer360Open] = useState(false);
  const [viewer3DOpen, setViewer3DOpen] = useState(false);

  const validPhotos = useVehicleGallery(vehicle?.id, vehicle?.plate);
  const currentPhoto = validPhotos[activePhotoIndex] ?? validPhotos[0];
  const demoCover = getDemoVehicleMedia(vehicle?.plate)?.cover;

  if (isLoading || !vehicle) {
    return (
      <Screen>
        <AppHeader title="Detail Kendaraan" onBack={() => navigation.goBack()} />
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <AppHeader title="Detail Kendaraan" onBack={() => navigation.goBack()} />

      <View style={[styles.hero, { backgroundColor: vehicle.tint }]}>
        {currentPhoto ? (
          <Image
            source={currentPhoto.source ?? { uri: currentPhoto.url ?? undefined }}
            style={styles.heroImage}
            resizeMode="cover"
          />
        ) : (
          <Image
            source={demoCover ?? require('../../../assets/figma/car_default_mpv.jpg')}
            style={styles.heroImage}
            resizeMode="cover"
          />
        )}
        <View style={styles.heroBadge}>
          <ShieldCheck size={14} color={colors.text.white} />
          <Text style={styles.heroBadgeText}>
            {vehicle.status === 'Charging'
              ? 'Sedang Diisi Daya'
              : vehicle.status === 'Tersedia'
                ? 'Available'
                : vehicle.status}
          </Text>
        </View>
        <Pressable
          style={{
            position: 'absolute',
            bottom: 12,
            left: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: 'rgba(26, 33, 56, 0.9)',
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 999,
          }}
          onPress={() => setViewer3DOpen(true)}
        >
          <Box size={13} color={colors.text.white} />
          <Text style={styles.heroBadgeText}>3D</Text>
        </Pressable>
        {validPhotos.length > 0 ? (
          <Pressable
            style={{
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
            }}
            onPress={() => setViewer360Open(true)}
          >
            <RotateCw size={13} color={colors.text.white} />
            <Text style={styles.heroBadgeText}>{`GALERI (${validPhotos.length})`}</Text>
          </Pressable>
        ) : null}
      </View>

      {validPhotos.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, marginTop: 10 }}
        >
          {validPhotos.map((photo, idx) => (
            <Pressable
              key={photo.id}
              onPress={() => setActivePhotoIndex(idx)}
              style={{
                width: 66,
                height: 54,
                borderRadius: 12,
                overflow: 'hidden',
                borderWidth: idx === activePhotoIndex ? 2 : 1,
                borderColor: idx === activePhotoIndex ? colors.primary : colors.border,
              }}
            >
              <Image source={photo.source ?? { uri: photo.url ?? undefined }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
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

      <Vehicle3DViewer
        visible={viewer3DOpen}
        label={vehicle.name}
        plate={vehicle.plate}
        name={vehicle.name}
        onClose={() => setViewer3DOpen(false)}
      />

      <View style={styles.titleRow}>
        <View style={styles.titleText}>
          <Text style={styles.name}>{vehicle.name}</Text>
          <Text style={styles.meta}>
            {vehicle.transmission} • {vehicle.seats} kursi • {vehicle.year}
          </Text>
        </View>
        <View style={styles.rating}>
          <Star size={13} color={colors.secondary} />
          <Text style={styles.ratingText}>{vehicle.rating ? vehicle.rating.toFixed(1) : '-'}</Text>
        </View>
      </View>

      <Text style={styles.description}>
        {vehicle.description?.trim() ||
          `Deskripsi unit ${vehicle.name} belum diisi oleh mitra.`}
      </Text>

      <Card style={styles.specs}>
        <Spec icon={Settings2} label="Transmisi" value={vehicle.transmission} />
        <Spec icon={Users} label="Kapasitas" value={`${vehicle.seats} kursi`} />
        {vehicle.powertrain === 'ev' && vehicle.luggageCapacityLiters != null ? (
          <Spec
            icon={Briefcase}
            label="Bagasi"
            value={`${vehicle.luggageCapacityLiters} L${vehicle.luggageBags ? ` (${vehicle.luggageBags} koper)` : ''}`}
          />
        ) : null}
        {vehicle.powertrain === 'ev' && vehicle.batteryCapacityKwh != null ? (
          <Spec icon={Zap} label="Kapasitas Baterai" value={`${vehicle.batteryCapacityKwh} kWh`} />
        ) : null}
      </Card>

      {vehicle.powertrain === 'ev' ? (
        <Card style={styles.evCard}>
          <View style={styles.evHeaderRow}>
            <View style={styles.evBadge}>
              <Zap size={13} color={colors.text.white} />
              <Text style={styles.evBadgeText}>MOBIL LISTRIK (EV)</Text>
            </View>
            <Text style={styles.evTimestamp}>
              {formatBatteryUpdatedLabel(vehicle.batteryUpdatedAt)}
            </Text>
          </View>

          <View style={styles.evGrid}>
            <View style={styles.evMetricBox}>
              <BatteryCharging size={18} color={colors.success} />
              <Text style={styles.evMetricLabel}>Sisa Baterai</Text>
              <Text style={styles.evMetricValue}>
                {vehicle.batterySocPercent != null ? `${vehicle.batterySocPercent}%` : '-'}
              </Text>
            </View>
            <View style={styles.evMetricBox}>
              <MapPin size={18} color={colors.primary} />
              <Text style={styles.evMetricLabel}>Estimasi Jarak</Text>
              <Text style={styles.evMetricValue}>
                {vehicle.estimatedRangeKm != null ? `${vehicle.estimatedRangeKm} km` : '-'}
              </Text>
            </View>
          </View>

          <View style={styles.evInfoList}>
            <View style={styles.evInfoRow}>
              <PlugZap size={16} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.evInfoLabel}>Konektor & Daya Pengisian</Text>
                <Text style={styles.evInfoVal}>
                  {formatChargingConnectors(vehicle.chargingConnectors)}
                  {vehicle.maxAcKw ? ` • AC ${vehicle.maxAcKw} kW` : ''}
                  {vehicle.maxDcKw ? ` • DC ${vehicle.maxDcKw} kW` : ''}
                </Text>
              </View>
            </View>

            <View style={styles.evInfoRow}>
              <Zap size={16} color={vehicle.hasPortableCharger ? colors.success : colors.text.muted} />
              <View style={{ flex: 1 }}>
                <Text style={styles.evInfoLabel}>Portable Charger Bawaan</Text>
                <Text style={styles.evInfoVal}>
                  {vehicle.hasPortableCharger
                    ? 'Tersedia di bagasi unit (colokan standar rumah)'
                    : 'Tidak tersedia — gunakan SPKLU umum sesuai tipe konektor'}
                </Text>
              </View>
            </View>

            <View style={styles.evInfoRow}>
              <Clock size={16} color={colors.warning} />
              <View style={{ flex: 1 }}>
                <Text style={styles.evInfoLabel}>Ketentuan Pengisian & Pengembalian</Text>
                <Text style={styles.evInfoVal}>
                  Kembali minimal {vehicle.minReturnSocPercent ?? 30}% baterai • Jeda charging mitra{' '}
                  {vehicle.chargingBufferHours ?? 2} jam • Deposit EV{' '}
                  {formatRupiah(vehicle.evDepositAmount ?? 0)}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.evGuideBox}>
            <Text style={styles.evGuideTitle}>Panduan Pengisian Daya (Charging)</Text>
            <Text style={styles.evGuideDesc}>
              Gunakan aplikasi PLN Mobile untuk cek lokasi & transaksi SPKLU, atau datang langsung ke
              titik SPKLU Palembang terdekat dengan konektor {formatChargingConnectors(vehicle.chargingConnectors)}.
            </Text>
            <View style={styles.evGuideActions}>
              <Pressable
                style={styles.evGuidePrimaryBtn}
                onPress={async () => {
                  const opened = await openPlnMobileOrSpkluGuide();
                  if (!opened) {
                    Alert.alert('PLN Mobile', 'Silakan buka aplikasi PLN Mobile untuk mencari titik SPKLU terdekat.');
                  }
                }}
              >
                <ExternalLink size={14} color={colors.text.white} />
                <Text style={styles.evGuidePrimaryText}>Buka PLN Mobile</Text>
              </Pressable>
              <Pressable
                style={styles.evGuideSecondaryBtn}
                onPress={() => navigation.navigate('RenterMap', { mode: 'discovery', showSpklu: true })}
              >
                <MapPin size={14} color={colors.primary} />
                <Text style={styles.evGuideSecondaryText}>Peta SPKLU</Text>
              </Pressable>
            </View>
          </View>
        </Card>
      ) : null}

      <Pressable
        style={styles.mitraCard}
        onPress={() => vehicle.mitraId && navigation.navigate('MitraProfile', { id: vehicle.mitraId })}
      >
        <View style={styles.mitraAvatar}>
          <Image
            source={require('../../../assets/figma/mitra_showroom.jpg')}
            style={{ width: '100%', height: '100%', borderRadius: 12 }}
            resizeMode="cover"
          />
        </View>
        <View style={styles.mitraText}>
          <Text style={styles.mitraName}>{vehicle.mitra}</Text>
          <Text style={styles.mitraMeta}>{vehicle.location || 'Lokasi belum tersedia'}</Text>
        </View>
        <Text style={styles.mitraLink}>Lihat</Text>
      </Pressable>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Ulasan Terbaru</Text>
        <Pressable onPress={() => navigation.navigate('Reviews', { vehicleId: vehicle.id, mitraId: vehicle.mitraId })}>
          <Text style={styles.sectionLink}>Lihat semua</Text>
        </Pressable>
      </View>

      {reviews.slice(0, 2).map((review) => (
        <View key={review.id} style={styles.review}>
          <View style={styles.reviewTop}>
            <Text style={styles.reviewAuthor}>{review.author}</Text>
            <View style={styles.rating}>
              <Star size={11} color={colors.secondary} />
              <Text style={styles.ratingText}>{review.rating}</Text>
            </View>
          </View>
          <Text style={styles.reviewBody}>{review.body}</Text>
        </View>
      ))}
      {reviews.length === 0 && <Text style={styles.reviewBody}>Belum ada ulasan untuk kendaraan ini.</Text>}

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.priceLabel}>Harga sewa</Text>
          <Text style={styles.price}>{formatRupiah(vehicle.pricePerDay)}/hari</Text>
        </View>
        <PrimaryButton
          label="Pesan Sekarang"
          style={styles.cta}
          onPress={() => navigation.navigate('DatePicker', { vehicleId: vehicle.id })}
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
    height: 200,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.base,
  },
  heroImage: {
    width: 340,
    height: 200,
    resizeMode: 'cover',
  },
  heroBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroBadgeText: {
    ...typography.caption,
    color: colors.text.white,
    fontWeight: '700',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleText: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...typography.h3,
  },
  meta: {
    ...typography.caption,
    color: colors.text.muted,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.card,
  },
  ratingText: {
    ...typography.caption,
    fontWeight: '700',
  },
  description: {
    ...typography.bodySm,
    color: colors.text.secondary,
    marginTop: spacing.sm,
    lineHeight: 19,
  },
  specs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.base,
    backgroundColor: colors.surface,
    marginTop: spacing.base,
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
  mitraCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.base,
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.card,
  },
  mitraAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mitraText: {
    flex: 1,
    gap: 2,
  },
  mitraName: {
    ...typography.bodySm,
    fontWeight: '700',
  },
  mitraMeta: {
    ...typography.caption,
    color: colors.text.muted,
  },
  mitraLink: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.secondary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
  },
  sectionLink: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.secondary,
  },
  review: {
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: 4,
  },
  reviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewAuthor: {
    ...typography.bodySm,
    fontWeight: '700',
  },
  reviewBody: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 17,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.base,
    marginTop: spacing.lg,
    padding: spacing.base,
    borderRadius: 16,
    backgroundColor: colors.card,
  },
  priceLabel: {
    ...typography.caption,
    color: colors.text.muted,
  },
  price: {
    ...typography.h3,
  },
  cta: {
    flex: 1,
  },
  evCard: {
    marginTop: spacing.base,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  evHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  evBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.success,
  },
  evBadgeText: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '800',
    color: colors.text.white,
    letterSpacing: 0.4,
  },
  evTimestamp: {
    ...typography.caption,
    color: colors.text.muted,
  },
  evGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  evMetricBox: {
    flex: 1,
    padding: spacing.md,
    borderRadius: 14,
    backgroundColor: colors.card,
    gap: 3,
  },
  evMetricLabel: {
    ...typography.caption,
    color: colors.text.muted,
    marginTop: 2,
  },
  evMetricValue: {
    ...typography.h3,
    fontSize: 18,
  },
  evInfoList: {
    gap: spacing.sm,
  },
  evInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  evInfoLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.text.secondary,
  },
  evInfoVal: {
    ...typography.caption,
    color: colors.text.muted,
    lineHeight: 17,
  },
  evGuideBox: {
    padding: spacing.md,
    borderRadius: 14,
    backgroundColor: 'rgba(31, 122, 77, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(31, 122, 77, 0.2)',
    gap: spacing.sm,
  },
  evGuideTitle: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.primary,
  },
  evGuideDesc: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 17,
  },
  evGuideActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 2,
  },
  evGuidePrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  evGuidePrimaryText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.text.white,
  },
  evGuideSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  evGuideSecondaryText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
});
