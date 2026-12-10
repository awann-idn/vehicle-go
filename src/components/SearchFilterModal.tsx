import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Star, X } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

export type SearchFilterState = {
  transmission: 'Semua' | 'Matic' | 'Manual';
  seats: 'Semua' | '2' | '5' | '7';
  maxPrice: number | null;
  minRating: number | null;
  powertrain: 'Semua' | 'EV' | 'BBM';
  connector: 'Semua' | 'AC Type 2' | 'DC CCS2' | 'CHAdeMO';
};

export const DEFAULT_SEARCH_FILTERS: SearchFilterState = {
  transmission: 'Semua',
  seats: 'Semua',
  maxPrice: null,
  minRating: null,
  powertrain: 'Semua',
  connector: 'Semua',
};

type Props = {
  visible: boolean;
  initialFilters: SearchFilterState;
  onClose: () => void;
  onApply: (filters: SearchFilterState) => void;
};

const TRANSMISSIONS: SearchFilterState['transmission'][] = ['Semua', 'Matic', 'Manual'];
const SEATS: SearchFilterState['seats'][] = ['Semua', '2', '5', '7'];
const PRICE_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Semua', value: null },
  { label: '≤ Rp 350rb', value: 350_000 },
  { label: '≤ Rp 750rb', value: 750_000 },
  { label: '≤ Rp 1.5jt', value: 1_500_000 },
];
const RATING_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Semua', value: null },
  { label: '4.5+', value: 4.5 },
  { label: '4.0+', value: 4.0 },
];
const POWERTRAIN_OPTIONS: SearchFilterState['powertrain'][] = ['Semua', 'EV', 'BBM'];
const CONNECTOR_OPTIONS: SearchFilterState['connector'][] = ['Semua', 'AC Type 2', 'DC CCS2', 'CHAdeMO'];

export function SearchFilterModal({ visible, initialFilters, onClose, onApply }: Props) {
  const [draftOverride, setDraftOverride] = useState<SearchFilterState | null>(null);
  const draft = draftOverride ?? initialFilters;

  const updateDraft = (updater: (prev: SearchFilterState) => SearchFilterState) => {
    setDraftOverride((prev) => updater(prev ?? initialFilters));
  };

  const handleClose = () => {
    setDraftOverride(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={handleClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Filter Pencarian</Text>
              <Text style={styles.subtitle}>Temukan kendaraan sesuai kebutuhan Anda</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={handleClose}>
              <X size={18} color={colors.text.primary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <Text style={styles.sectionLabel}>TRANSMISI</Text>
            <View style={styles.segmentRow}>
              {TRANSMISSIONS.map((item) => {
                const active = draft.transmission === item;
                return (
                  <Pressable
                    key={item}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                    onPress={() => updateDraft((prev) => ({ ...prev, transmission: item }))}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>KAPASITAS KURSI</Text>
            <View style={styles.chipRow}>
              {SEATS.map((item) => {
                const active = draft.seats === item;
                return (
                  <Pressable
                    key={item}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => updateDraft((prev) => ({ ...prev, seats: item }))}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {item === 'Semua' ? 'Semua' : item === '7' ? '7+ Kursi' : `${item} Kursi`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>BATAS HARGA PER HARI</Text>
            <View style={styles.chipRow}>
              {PRICE_OPTIONS.map((opt) => {
                const active = draft.maxPrice === opt.value;
                return (
                  <Pressable
                    key={opt.label}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => updateDraft((prev) => ({ ...prev, maxPrice: opt.value }))}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>RATING MINIMUM</Text>
            <View style={styles.chipRow}>
              {RATING_OPTIONS.map((opt) => {
                const active = draft.minRating === opt.value;
                return (
                  <Pressable
                    key={opt.label}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => updateDraft((prev) => ({ ...prev, minRating: opt.value }))}
                  >
                    <View style={styles.ratingChipInner}>
                      <Star
                        size={12}
                        color={active ? colors.text.white : colors.secondary}
                        fill={active ? colors.text.white : colors.secondary}
                      />
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>TENAGA PENGGERAK</Text>
            <View style={styles.segmentRow}>
              {POWERTRAIN_OPTIONS.map((item) => {
                const active = draft.powertrain === item;
                return (
                  <Pressable
                    key={item}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                    onPress={() => updateDraft((prev) => ({ ...prev, powertrain: item }))}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {item === 'EV' ? 'Listrik (EV)' : item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>KONEKTOR CHARGING (EV)</Text>
            <View style={styles.chipRow}>
              {CONNECTOR_OPTIONS.map((item) => {
                const active = draft.connector === item;
                return (
                  <Pressable
                    key={item}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => updateDraft((prev) => ({ ...prev, connector: item }))}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              style={styles.resetBtn}
              onPress={() => setDraftOverride(DEFAULT_SEARCH_FILTERS)}
            >
              <Text style={styles.resetText}>RESET</Text>
            </Pressable>
            <Pressable
              style={styles.applyBtn}
              onPress={() => {
                onApply(draft);
                setDraftOverride(null);
                onClose();
              }}
            >
              <Text style={styles.applyText}>TERAPKAN FILTER</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 33, 56, 0.45)',
    justifyContent: 'flex-end',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    maxHeight: '82%',
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.base,
  },
  title: {
    ...typography.h3,
    fontSize: 20,
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.text.muted,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingBottom: spacing.lg,
  },
  sectionLabel: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 11,
    color: colors.text.muted,
    letterSpacing: 0.8,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 13,
    color: colors.text.secondary,
  },
  segmentTextActive: {
    color: colors.text.white,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: colors.surfaceMuted,
  },
  chipActive: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 12,
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.text.white,
  },
  ratingChipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
  },
  resetBtn: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
  },
  resetText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.text.secondary,
    letterSpacing: 0.6,
  },
  applyBtn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  applyText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 13,
    color: colors.text.white,
    letterSpacing: 0.8,
  },
});
