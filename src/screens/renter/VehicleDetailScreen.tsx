import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronLeft, ChevronRight, RotateCw, Settings2, ShieldCheck, Star, Users, X } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Card } from '../../components/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { formatRupiah } from '../../lib/formatters';
import { useVehicle, useVehiclePhotos } from '../../hooks/useVehicles';
import { useReviews } from '../../hooks/useReviews';

type Props = NativeStackScreenProps<RootStackParamList, 'VehicleDetail'>;

export default function VehicleDetailScreen({ navigation, route }: Props) {
  const { data: vehicle, isLoading } = useVehicle(route.params.id);
  const { data: photos = [] } = useVehiclePhotos(route.params.id);
  const { data: reviews = [] } = useReviews('vehicle', route.params.id);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [viewer360Open, setViewer360Open] = useState(false);

  const validPhotos = photos.filter((p) => !!p.url);
  const currentPhoto = validPhotos[activePhotoIndex] ?? validPhotos[0];

  const stepAngle = (delta: number) => {
    if (validPhotos.length === 0) return;
    setActivePhotoIndex((prev) => (prev + delta + validPhotos.length) % validPhotos.length);
  };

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
        {currentPhoto?.url ? (
          <Image source={{ uri: currentPhoto.url }} style={styles.heroImage} resizeMode="cover" />
        ) : (
          <Image source={require('../../../assets/figma/car_default_mpv.jpg')} style={styles.heroImage} resizeMode="cover" />
        )}
        <View style={styles.heroBadge}>
          <ShieldCheck size={14} color={colors.text.white} />
          <Text style={styles.heroBadgeText}>Available</Text>
        </View>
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
          <Text style={styles.heroBadgeText}>360° VIEW</Text>
        </Pressable>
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
              <Image source={{ uri: photo.url ?? undefined }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <Modal visible={viewer360Open} animationType="fade" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(15, 20, 35, 0.95)', justifyContent: 'center', padding: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700' }}>
              360° View • {currentPhoto?.angle || 'Semua Sudut'} ({validPhotos.length ? activePhotoIndex + 1 : 0}/{validPhotos.length})
            </Text>
            <Pressable onPress={() => setViewer360Open(false)} style={{ padding: 8, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20 }}>
              <X size={20} color="#FFFFFF" />
            </Pressable>
          </View>
          <View style={{ height: 300, borderRadius: 20, overflow: 'hidden', backgroundColor: '#1A2138', justifyContent: 'center', alignItems: 'center' }}>
            {currentPhoto?.url ? (
              <Image source={{ uri: currentPhoto.url }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            ) : (
              <Text style={{ color: '#9397A6' }}>Belum ada foto 360° untuk kendaraan ini.</Text>
            )}
          </View>
          {validPhotos.length > 1 ? (
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 20, marginTop: 20 }}>
              <Pressable onPress={() => stepAngle(-1)} style={{ padding: 12, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 999 }}>
                <ChevronLeft size={22} color="#FFFFFF" />
              </Pressable>
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Putar Sudut</Text>
              <Pressable onPress={() => stepAngle(1)} style={{ padding: 12, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 999 }}>
                <ChevronRight size={22} color="#FFFFFF" />
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>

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
      </Card>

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
});
