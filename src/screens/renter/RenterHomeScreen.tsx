import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Bell,
  Bike,
  CalendarDays,
  Car,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Zap,
} from 'lucide-react-native';
import { SkeletonCard } from '../../components/SkeletonCard';
import { VehicleShowcaseCard } from '../../components/VehicleShowcaseCard';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useVehicles } from '../../hooks/useVehicles';
import { useMitras } from '../../hooks/useMitras';
import { useAuth } from '../../features/auth/useAuth';
import { useUnreadNotificationsCount } from '../../hooks/useNotifications';
import { useOrders } from '../../hooks/useOrders';
import { useSearchPrefsStore } from '../../features/renter/searchPrefsStore';

type Props = NativeStackScreenProps<RootStackParamList, 'RenterApp'>;

function formatShortDate(iso: string | null): string {
  if (!iso) return 'Pilih tanggal';
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function RenterHomeScreen({ navigation }: Props) {
  const { user, profile } = useAuth();
  const { data: vehicles = [], isLoading, isError } = useVehicles();
  const { data: mitras = [] } = useMitras();
  const { data: orders = [] } = useOrders('renter', user?.id);
  const unreadCount = useUnreadNotificationsCount(user?.id);
  const startDate = useSearchPrefsStore((s) => s.startDate);
  const endDate = useSearchPrefsStore((s) => s.endDate);
  const [selectedCategory, setSelectedCategory] = useState<'Mobil' | 'Motor' | 'EV'>('Mobil');

  const firstName = useMemo(() => {
    const raw = profile?.full_name?.trim();
    if (!raw) return 'Rekan Vehigo';
    return raw.split(' ')[0];
  }, [profile?.full_name]);

  const activeOrder = useMemo(
    () => orders.find((order) => order.status === 'Berlangsung') ?? null,
    [orders]
  );

  const featuredVehicles = useMemo(() => {
    const filtered =
      selectedCategory === 'EV'
        ? vehicles.filter((v) => v.powertrain === 'ev')
        : vehicles.filter((v) => v.vehicleType === selectedCategory);
    return (filtered.length > 0 ? filtered : vehicles).slice(0, 5);
  }, [selectedCategory, vehicles]);

  return (
    <Screen scroll>
      {/* Top bar: Brand + Lokasi & Bell + Avatar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.brandMarkWrap}>
            <Image
              source={require('../../../assets/figma/vehigo_mark.png')}
              style={styles.brandMark}
              resizeMode="contain"
            />
          </View>
          <View style={styles.locationPill}>
            <MapPin size={13} color={colors.primary} />
            <Text style={styles.locationText}>Palembang, ID</Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <Pressable
            style={styles.bellBtn}
            onPress={() => navigation.navigate('Notifikasi' as never)}
          >
            <Bell size={19} color={colors.primary} />
            {unreadCount > 0 ? <View style={styles.dot} /> : null}
          </Pressable>
          <Pressable
            style={styles.avatarBtn}
            onPress={() => navigation.navigate('Profil' as never)}
          >
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImg} />
            ) : (
              <Text style={styles.avatarInitial}>
                {firstName.slice(0, 1).toUpperCase()}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* Personal 2-line greeting */}
      <View style={styles.greetingBlock}>
        <Text style={styles.greetingSub}>Halo {firstName},</Text>
        <Text style={styles.greetingTitle}>Mau jalan ke mana?</Text>
      </View>

      {/* Active trip geofence quick access */}
      {activeOrder ? (
        <Pressable
          style={styles.activeTripCard}
          onPress={() =>
            navigation.navigate('RenterMap', { mode: 'trip', orderId: activeOrder.id })
          }
        >
          <View style={styles.activeTripLeft}>
            <View style={styles.activePulse}>
              <Navigation size={16} color={colors.text.white} />
            </View>
            <View style={styles.activeTripText}>
              <Text style={styles.activeTripTitle} numberOfLines={1}>
                Sewa Aktif • {activeOrder.vehicle}
              </Text>
              <Text style={styles.activeTripSub} numberOfLines={1}>
                ID {activeOrder.code} • Pantau zona aman Palembang
              </Text>
            </View>
          </View>
          <View style={styles.activeTripAction}>
            <Text style={styles.activeTripActionText}>Peta</Text>
          </View>
        </Pressable>
      ) : null}

      {/* Search Bar with Filter + Mini-Map Trigger */}
      <View style={styles.searchRow}>
        <Pressable
          style={styles.searchBar}
          onPress={() => navigation.navigate('SearchResults')}
        >
          <Search size={18} color={colors.text.muted} />
          <Text style={styles.searchText} numberOfLines={1}>
            Cari mobil atau motor...
          </Text>
          <View style={styles.filterBadge}>
            <SlidersHorizontal size={15} color={colors.primary} />
          </View>
        </Pressable>

        <Pressable
          style={styles.miniMapBtn}
          onPress={() => navigation.navigate('RenterMap', { mode: 'discovery' })}
        >
          <MapIcon size={18} color={colors.primary} />
          <Text style={styles.miniMapLabel}>Peta</Text>
        </Pressable>
      </View>

      {/* Category Cards (Figma: Mobil & Motor) */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Kategori Kendaraan</Text>
          <Text style={styles.sectionSub}>Pilih armada sesuai kebutuhanmu</Text>
        </View>
      </View>

      <View style={styles.categoryRow}>
        <Pressable
          style={[
            styles.categoryCard,
            selectedCategory === 'Mobil' && styles.categoryCardActive,
          ]}
          onPress={() => {
            setSelectedCategory('Mobil');
            navigation.navigate('SearchResults', { category: 'Mobil' });
          }}
        >
          <View
            style={[
              styles.categoryIconCircle,
              selectedCategory === 'Mobil' && styles.categoryIconCircleActive,
            ]}
          >
            <Car
              size={22}
              color={selectedCategory === 'Mobil' ? colors.text.white : colors.primary}
            />
          </View>
          <Text
            style={[
              styles.categoryLabel,
              selectedCategory === 'Mobil' && styles.categoryLabelActive,
            ]}
          >
            Mobil
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.categoryCard,
            selectedCategory === 'Motor' && styles.categoryCardActive,
          ]}
          onPress={() => {
            setSelectedCategory('Motor');
            navigation.navigate('SearchResults', { category: 'Motor' });
          }}
        >
          <View
            style={[
              styles.categoryIconCircle,
              selectedCategory === 'Motor' && styles.categoryIconCircleActive,
            ]}
          >
            <Bike
              size={22}
              color={selectedCategory === 'Motor' ? colors.text.white : colors.primary}
            />
          </View>
          <Text
            style={[
              styles.categoryLabel,
              selectedCategory === 'Motor' && styles.categoryLabelActive,
            ]}
          >
            Motor
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.categoryCard,
            selectedCategory === 'EV' && styles.categoryCardActive,
          ]}
          onPress={() => {
            setSelectedCategory('EV');
            navigation.navigate('SearchResults', { category: 'EV' });
          }}
        >
          <View
            style={[
              styles.categoryIconCircle,
              selectedCategory === 'EV' && styles.categoryIconCircleActive,
            ]}
          >
            <Zap
              size={22}
              color={selectedCategory === 'EV' ? colors.text.white : colors.success}
            />
          </View>
          <Text
            style={[
              styles.categoryLabel,
              selectedCategory === 'EV' && styles.categoryLabelActive,
            ]}
            numberOfLines={1}
          >
            Mobil EV
          </Text>
        </Pressable>
      </View>

      {/* Bento Booking Card: Dates + Dark CTA */}
      <View style={styles.bentoBooking}>
        <Pressable
          style={styles.dateRow}
          onPress={() => navigation.navigate('DatePicker', {})}
        >
          <View style={styles.dateBox}>
            <Text style={styles.dateLabel}>MULAI</Text>
            <View style={styles.dateValueRow}>
              <CalendarDays size={14} color={colors.primary} />
              <Text style={styles.dateValue} numberOfLines={1}>
                {formatShortDate(startDate)}
              </Text>
            </View>
          </View>
          <View style={styles.dateBox}>
            <Text style={styles.dateLabel}>SELESAI</Text>
            <View style={styles.dateValueRow}>
              <CalendarDays size={14} color={colors.primary} />
              <Text style={styles.dateValue} numberOfLines={1}>
                {formatShortDate(endDate)}
              </Text>
            </View>
          </View>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.searchCta, pressed && { opacity: 0.9 }]}
          onPress={() =>
            navigation.navigate('SearchResults', {
              category: selectedCategory,
              startDate: startDate ?? undefined,
              endDate: endDate ?? undefined,
            })
          }
        >
          <Text style={styles.searchCtaText}>
            Cari {selectedCategory === 'EV' ? 'Mobil Listrik (EV)' : selectedCategory} di Palembang
          </Text>
        </Pressable>
      </View>

      {/* Promo Ampera Banner */}
      <Pressable onPress={() => navigation.navigate('SearchResults')}>
        <ImageBackground
          source={require('../../../assets/figma/promo_ampera_banner.jpg')}
          style={styles.promoBanner}
          imageStyle={{ borderRadius: 22 }}
        >
          <View style={styles.promoOverlay}>
            <View style={styles.promoBadge}>
              <ShieldCheck size={14} color={colors.secondaryButton} />
              <Text style={styles.promoBadgeText}>KONDISI TERDOKUMENTASI 360°</Text>
            </View>
            <Text style={styles.promoTitle}>Jelajahi Ampera dengan Gaya Baru</Text>
            <Text style={styles.promoBody}>
              Foto kondisi sebelum dan sesudah sewa, tanpa kejutan.
            </Text>
          </View>
        </ImageBackground>
      </Pressable>

      {/* Top Mitra List (Figma iPhone 17 - 1 style) */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Top Mitra</Text>
        <Pressable onPress={() => navigation.navigate('SearchResults')}>
          <Text style={styles.sectionLink}>Lihat semua</Text>
        </Pressable>
      </View>

      <View style={styles.mitraList}>
        {mitras.slice(0, 3).map((mitra) => (
          <Pressable
            key={mitra.id}
            style={styles.mitraRowCard}
            onPress={() => navigation.navigate('MitraProfile', { id: mitra.id })}
          >
            <Image
              source={require('../../../assets/figma/mitra_showroom.jpg')}
              style={styles.mitraThumb}
              resizeMode="cover"
            />
            <View style={styles.mitraInfo}>
              <View style={styles.mitraTopRow}>
                <Text style={styles.mitraName} numberOfLines={1}>
                  {mitra.name}
                </Text>
                <Text style={styles.mitraUnits}>{mitra.units} unit</Text>
              </View>
              <View style={styles.mitraRatingRow}>
                <Star size={12} color={colors.secondary} fill={colors.secondary} />
                <Text style={styles.mitraRatingText}>
                  {mitra.rating ? mitra.rating.toFixed(1) : '4.8'}
                </Text>
                <Text style={styles.mitraReviewCount}>
                  ({mitra.reviews || 0} ulasan)
                </Text>
              </View>
              <View style={styles.mitraBadges}>
                <View style={styles.verifiedTag}>
                  <Text style={styles.verifiedTagText}>VERIFIED</Text>
                </View>
                <View style={styles.verifiedTag}>
                  <Text style={styles.verifiedTagText}>PALEMBANG</Text>
                </View>
              </View>
            </View>
          </Pressable>
        ))}
      </View>

      {/* Pilihan Terpopuler (Showcase Cards) */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Pilihan Terpopuler</Text>
        <Pressable onPress={() => navigation.navigate('SearchResults')}>
          <Text style={styles.sectionLink}>Lihat semua</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={{ marginTop: spacing.sm }}>
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : isError ? (
        <Text style={styles.errorText}>Kendaraan belum dapat dimuat. Coba lagi nanti.</Text>
      ) : (
        <FlatList
          data={featuredVehicles}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <VehicleShowcaseCard
              vehicle={item}
              onPress={() => navigation.navigate('VehicleDetail', { id: item.id })}
              onBookPress={() => navigation.navigate('VehicleDetail', { id: item.id })}
            />
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  errorText: {
    color: colors.text.muted,
    ...typography.bodySm,
    marginTop: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMarkWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMark: {
    width: 24,
    height: 24,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  locationText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 12,
    color: colors.text.primary,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 15,
    color: colors.text.white,
  },
  greetingBlock: {
    marginBottom: spacing.base,
  },
  greetingSub: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 22,
    lineHeight: 28,
    color: colors.text.primary,
    letterSpacing: -0.4,
  },
  greetingTitle: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 26,
    lineHeight: 32,
    color: colors.primary,
    letterSpacing: -0.6,
  },
  activeTripCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: 18,
    padding: 14,
    marginBottom: spacing.md,
  },
  activeTripLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activePulse: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTripText: {
    flex: 1,
    gap: 2,
  },
  activeTripTitle: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 13,
    color: colors.text.white,
  },
  activeTripSub: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.78)',
  },
  activeTripAction: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.secondaryButton,
  },
  activeTripActionText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.text.primary,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
    paddingLeft: spacing.base,
    paddingRight: 8,
  },
  searchText: {
    flex: 1,
    ...typography.bodySm,
    color: colors.text.muted,
  },
  filterBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniMapBtn: {
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.secondaryButton,
    borderWidth: 1,
    borderColor: colors.stroke,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  miniMapLabel: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 10,
    color: colors.primary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
  },
  sectionSub: {
    ...typography.caption,
    color: colors.text.muted,
    marginTop: 2,
  },
  sectionLink: {
    ...typography.caption,
    fontFamily: 'Manrope_800ExtraBold',
    color: colors.secondary,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  categoryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.stroke,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 8,
  },
  categoryCardActive: {
    borderColor: colors.primary,
    shadowColor: '#1A2138',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  categoryIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIconCircleActive: {
    backgroundColor: colors.primary,
  },
  categoryLabel: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 14,
    color: colors.text.primary,
  },
  categoryLabelActive: {
    fontFamily: 'Manrope_800ExtraBold',
    color: colors.primary,
  },
  bentoBooking: {
    marginTop: spacing.md,
    gap: 10,
  },
  dateRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  dateBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.stroke,
    padding: 14,
    gap: 5,
  },
  dateLabel: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 10,
    color: colors.text.muted,
    letterSpacing: 0.7,
  },
  dateValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateValue: {
    ...typography.bodySm,
    fontFamily: 'Manrope_700Bold',
    color: colors.text.primary,
  },
  searchCta: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchCtaText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 14,
    color: colors.text.white,
    letterSpacing: 0.3,
  },
  promoBanner: {
    borderRadius: 22,
    overflow: 'hidden',
    marginTop: spacing.lg,
  },
  promoOverlay: {
    backgroundColor: 'rgba(26, 33, 56, 0.62)',
    padding: spacing.lg,
    gap: 6,
  },
  promoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  promoBadgeText: {
    ...typography.caption,
    color: colors.secondaryButton,
    fontFamily: 'Manrope_800ExtraBold',
    letterSpacing: 0.4,
  },
  promoTitle: {
    ...typography.h3,
    color: colors.text.white,
  },
  promoBody: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.82)',
  },
  mitraList: {
    gap: spacing.md,
  },
  mitraRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.stroke,
    padding: 12,
  },
  mitraThumb: {
    width: 68,
    height: 68,
    borderRadius: 14,
  },
  mitraInfo: {
    flex: 1,
    gap: 4,
  },
  mitraTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  mitraName: {
    flex: 1,
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 15,
    color: colors.text.primary,
  },
  mitraUnits: {
    ...typography.caption,
    fontFamily: 'Manrope_700Bold',
    color: colors.text.muted,
  },
  mitraRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mitraRatingText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.text.primary,
  },
  mitraReviewCount: {
    ...typography.caption,
    color: colors.text.muted,
  },
  mitraBadges: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  verifiedTag: {
    backgroundColor: colors.secondaryButton,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  verifiedTagText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 9,
    color: colors.text.primary,
    letterSpacing: 0.4,
  },
});
