import React, { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Building2,
  CalendarDays,
  Car,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  Star,
} from 'lucide-react-native';
import { SkeletonCard } from '../../components/SkeletonCard';
import { VehicleShowcaseCard } from '../../components/VehicleShowcaseCard';
import {
  DEFAULT_SEARCH_FILTERS,
  SearchFilterModal,
  SearchFilterState,
} from '../../components/SearchFilterModal';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { SegmentedTabs } from '../../components/SegmentedTabs';
import { EmptyState } from '../../components/EmptyState';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useVehicles } from '../../hooks/useVehicles';
import { useMitras } from '../../hooks/useMitras';
import { useVehicleAvailability } from '../../hooks/useVehicleAvailability';

type Props = NativeStackScreenProps<RootStackParamList, 'SearchResults'>;

const SCOPE_TABS = ['Semua', 'Kendaraan', 'Mitra'];

export default function SearchResultsScreen({ navigation, route }: Props) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<string>('Semua');
  const [category, setCategory] = useState<'Semua' | 'Mobil' | 'Motor' | 'EV'>(
    route.params?.category ?? 'Semua'
  );
  const [filters, setFilters] = useState<SearchFilterState>(DEFAULT_SEARCH_FILTERS);
  const [filterVisible, setFilterVisible] = useState(false);

  const startDate = route.params?.startDate;
  const endDate = route.params?.endDate;

  const { data: vehicles = [], isLoading: vehiclesLoading } = useVehicles();
  const { data: mitras = [], isLoading: mitrasLoading } = useMitras();
  const {
    data: unavailableIds = [],
    isFetching: checkingAvailability,
    isError: availabilityError,
  } = useVehicleAvailability(
    vehicles.map((vehicle) => vehicle.id),
    startDate,
    endDate
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.transmission !== 'Semua') count += 1;
    if (filters.seats !== 'Semua') count += 1;
    if (filters.maxPrice !== null) count += 1;
    if (filters.minRating !== null) count += 1;
    if (filters.powertrain !== 'Semua') count += 1;
    if (filters.connector !== 'Semua') count += 1;
    return count;
  }, [filters]);

  const filteredVehicles = useMemo(() => {
    const unavailable = new Set(unavailableIds);
    const q = query.trim().toLowerCase();
    return vehicles.filter((vehicle) => {
      if (unavailable.has(vehicle.id)) return false;

      if (category === 'Motor' && vehicle.vehicleType !== 'Motor') return false;
      if (category === 'Mobil' && vehicle.vehicleType !== 'Mobil') return false;
      if (category === 'EV' && vehicle.powertrain !== 'ev') return false;

      const matchesQuery =
        !q ||
        vehicle.name.toLowerCase().includes(q) ||
        vehicle.mitra.toLowerCase().includes(q) ||
        vehicle.location.toLowerCase().includes(q);
      if (!matchesQuery) return false;

      if (filters.transmission !== 'Semua' && vehicle.transmission !== filters.transmission) {
        return false;
      }
      if (filters.seats === '2' && vehicle.seats > 2) return false;
      if (filters.seats === '5' && vehicle.seats !== 5) return false;
      if (filters.seats === '7' && vehicle.seats < 7) return false;
      if (filters.maxPrice !== null && vehicle.pricePerDay > filters.maxPrice) return false;
      if (filters.minRating !== null && vehicle.rating < filters.minRating) return false;
      if (filters.powertrain === 'EV' && vehicle.powertrain !== 'ev') return false;
      if (filters.powertrain === 'BBM' && vehicle.powertrain === 'ev') return false;
      if (
        filters.connector !== 'Semua' &&
        !(vehicle.chargingConnectors ?? []).includes(filters.connector)
      ) {
        return false;
      }

      return true;
    });
  }, [category, filters, query, unavailableIds, vehicles]);

  const filteredMitras = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mitras.filter(
      (m) => !q || m.name.toLowerCase().includes(q) || m.distance.toLowerCase().includes(q)
    );
  }, [mitras, query]);

  const showVehicles = scope === 'Semua' || scope === 'Kendaraan';
  const showMitras = scope === 'Semua' || scope === 'Mitra';
  const isLoading = vehiclesLoading || mitrasLoading;

  return (
    <Screen scroll>
      <AppHeader
        title="Penelusuran"
        onBack={() => navigation.goBack()}
        right={
          <Pressable
            style={styles.mapPillBtn}
            onPress={() => navigation.navigate('RenterMap', { mode: 'discovery' })}
          >
            <MapIcon size={15} color={colors.primary} />
            <Text style={styles.mapPillText}>Peta</Text>
          </Pressable>
        }
      />

      {/* Search bar + Filter modal trigger */}
      <View style={styles.searchBox}>
        <Search size={18} color={colors.text.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari kendaraan atau mitra di Palembang..."
          placeholderTextColor={colors.text.muted}
          value={query}
          onChangeText={setQuery}
        />
        <Pressable style={styles.filterBtn} onPress={() => setFilterVisible(true)}>
          <SlidersHorizontal size={16} color={colors.primary} />
          {activeFilterCount > 0 ? <View style={styles.filterDot} /> : null}
        </Pressable>
      </View>

      {/* Active filter / category / date chips */}
      <View style={styles.chipsRow}>
        {(['Semua', 'Mobil', 'Motor', 'EV'] as const).map((cat) => {
          const active = category === cat;
          return (
            <Pressable
              key={cat}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {cat === 'EV' ? 'Mobil EV' : cat}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          style={styles.chip}
          onPress={() => navigation.navigate('DatePicker', {})}
        >
          <CalendarDays size={12} color={colors.primary} />
          <Text style={styles.chipText}>
            {startDate && endDate ? `${startDate} – ${endDate}` : 'Pilih Tanggal'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.scopeWrap}>
        <SegmentedTabs options={SCOPE_TABS} value={scope} onChange={setScope} />
      </View>

      {checkingAvailability ? (
        <Text style={styles.metaInfo}>Memeriksa ketersediaan pada tanggal yang dipilih...</Text>
      ) : availabilityError && startDate && endDate ? (
        <Text style={styles.metaInfo}>
          Ketersediaan tanggal belum dapat dicek. Konfirmasi ulang saat checkout.
        </Text>
      ) : null}

      {isLoading ? (
        <View style={{ marginTop: spacing.md }}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <>
          {showMitras && filteredMitras.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionHeading}>
                Mitra Terverifikasi ({filteredMitras.length})
              </Text>
              {filteredMitras.slice(0, scope === 'Mitra' ? 20 : 2).map((mitra) => (
                <Pressable
                  key={mitra.id}
                  style={styles.mitraCard}
                  onPress={() => navigation.navigate('MitraProfile', { id: mitra.id })}
                >
                  <Image
                    source={require('../../../assets/figma/mitra_showroom.jpg')}
                    style={styles.mitraThumb}
                    resizeMode="cover"
                  />
                  <View style={styles.mitraBody}>
                    <Text style={styles.mitraName} numberOfLines={1}>
                      {mitra.name}
                    </Text>
                    <Text style={styles.mitraAddress} numberOfLines={1}>
                      {mitra.distance || 'Palembang, Sumatera Selatan'}
                    </Text>
                    <View style={styles.mitraMetaRow}>
                      <Star size={12} color={colors.secondary} fill={colors.secondary} />
                      <Text style={styles.mitraRating}>
                        {mitra.rating ? mitra.rating.toFixed(1) : '4.8'}
                      </Text>
                      <Text style={styles.mitraUnits}>• {mitra.units} unit armada</Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}

          {showVehicles ? (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionHeading}>
                Kendaraan Tersedia ({filteredVehicles.length})
              </Text>
              {filteredVehicles.length === 0 ? (
                <EmptyState
                  icon={Car}
                  title="Kendaraan tidak ditemukan"
                  message="Coba ubah kata kunci atau reset filter pencarian Anda."
                />
              ) : (
                filteredVehicles.map((vehicle) => (
                  <VehicleShowcaseCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    onPress={() => navigation.navigate('VehicleDetail', { id: vehicle.id })}
                    onBookPress={() => navigation.navigate('VehicleDetail', { id: vehicle.id })}
                  />
                ))
              )}
            </View>
          ) : null}

          {!showVehicles && filteredMitras.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="Mitra tidak ditemukan"
              message="Belum ada mitra yang sesuai dengan pencarian Anda."
            />
          ) : null}
        </>
      )}

      <SearchFilterModal
        visible={filterVisible}
        initialFilters={filters}
        onClose={() => setFilterVisible(false)}
        onApply={setFilters}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  mapPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.secondaryButton,
  },
  mapPillText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.primary,
  },
  searchBox: {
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
  searchInput: {
    flex: 1,
    ...typography.bodySm,
    color: colors.text.primary,
    paddingVertical: 10,
  },
  filterBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 12,
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.text.white,
  },
  scopeWrap: {
    marginTop: spacing.md,
  },
  metaInfo: {
    ...typography.caption,
    color: colors.text.muted,
    marginTop: spacing.sm,
  },
  sectionBlock: {
    marginTop: spacing.lg,
  },
  sectionHeading: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 15,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  mitraCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.stroke,
    padding: 12,
    marginBottom: spacing.md,
  },
  mitraThumb: {
    width: 58,
    height: 58,
    borderRadius: 14,
  },
  mitraBody: {
    flex: 1,
    gap: 3,
  },
  mitraName: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 14,
    color: colors.text.primary,
  },
  mitraAddress: {
    ...typography.caption,
    color: colors.text.muted,
  },
  mitraMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  mitraRating: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.text.primary,
  },
  mitraUnits: {
    ...typography.caption,
    color: colors.text.secondary,
  },
});
