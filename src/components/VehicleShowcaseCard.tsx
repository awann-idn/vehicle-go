import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { BatteryCharging, RotateCw, Settings2, Star, Users, Zap } from 'lucide-react-native';
import { Vehicle } from '../api/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { formatRupiah } from '../lib/formatters';
import { getDemoVehicleMedia } from '../lib/demoVehicleMedia';

type Props = {
  vehicle: Vehicle;
  onPress: () => void;
  onBookPress?: () => void;
};

export function VehicleShowcaseCard({ vehicle, onPress, onBookPress }: Props) {
  const isAvailable = vehicle.status === 'Tersedia';
  const isCharging = vehicle.status === 'Charging';
  const isEv = vehicle.powertrain === 'ev';
  const demoMedia = getDemoVehicleMedia(vehicle.plate);
  const statusDotColor = isAvailable
    ? colors.success
    : isCharging
      ? colors.warning
      : colors.danger;

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={[styles.mediaWrap, { backgroundColor: vehicle.tint || colors.surfaceMuted }]}>
        <Image
          source={
            vehicle.photoUrl
              ? { uri: vehicle.photoUrl }
              : demoMedia?.cover ?? require('../../assets/figma/car_default_mpv.jpg')
          }
          style={styles.image}
          resizeMode="cover"
        />

        <View style={styles.topOverlay}>
          <View style={styles.statusPill}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: statusDotColor },
              ]}
            />
            <Text style={styles.statusText}>
              {isAvailable ? 'Tersedia' : isCharging ? 'Sedang Charging' : vehicle.status}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {isEv ? (
              <View style={styles.evPill}>
                <Zap size={11} color={colors.text.white} />
                <Text style={styles.badge360Text}>EV</Text>
              </View>
            ) : null}
            {vehicle.has360Photos || (demoMedia?.photos?.length ?? 0) >= 4 ? (
              <View style={styles.badge360}>
                <RotateCw size={11} color={colors.text.white} />
                <Text style={styles.badge360Text}>FOTO</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={styles.titleCol}>
            <Text style={styles.name} numberOfLines={1}>
              {vehicle.name}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {vehicle.mitra} • {vehicle.year || 2023} • {vehicle.location}
            </Text>
          </View>

          <View style={styles.ratingPill}>
            <Star size={12} color={colors.secondary} fill={colors.secondary} />
            <Text style={styles.ratingText}>
              {vehicle.rating ? vehicle.rating.toFixed(1) : '5.0'}
            </Text>
          </View>
        </View>

        <View style={styles.specRow}>
          <View style={styles.specItem}>
            <Settings2 size={13} color={colors.text.secondary} />
            <Text style={styles.specText}>{vehicle.transmission.toUpperCase()}</Text>
          </View>
          <View style={styles.specItem}>
            <Users size={13} color={colors.text.secondary} />
            <Text style={styles.specText}>{vehicle.seats} KURSI</Text>
          </View>
          {isEv && vehicle.batterySocPercent != null ? (
            <View style={styles.specItem}>
              <BatteryCharging size={13} color={colors.success} />
              <Text style={[styles.specText, { color: colors.success }]}>
                {vehicle.batterySocPercent}%{vehicle.estimatedRangeKm != null ? ` • ${vehicle.estimatedRangeKm} KM` : ''}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.tagRow}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>LEPAS KUNCI</Text>
          </View>
          {isEv ? (
            <>
              {vehicle.hasPortableCharger ? (
                <View style={[styles.tag, styles.evTag]}>
                  <Text style={[styles.tagText, styles.evTagText]}>PORTABLE CHARGER</Text>
                </View>
              ) : null}
              {vehicle.chargingConnectors && vehicle.chargingConnectors.length > 0 ? (
                <View style={styles.tag}>
                  <Text style={styles.tagText}>{vehicle.chargingConnectors.join(' / ')}</Text>
                </View>
              ) : null}
            </>
          ) : (
            <View style={styles.tag}>
              <Text style={styles.tagText}>TANPA DEPOSIT</Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.priceBlock}>
            <Text style={styles.price}>{formatRupiah(vehicle.pricePerDay)}</Text>
            <Text style={styles.priceUnit}>/ hari</Text>
          </View>

          <Pressable
            disabled={!isAvailable}
            onPress={onBookPress ?? onPress}
            style={({ pressed }) => [
              styles.bookBtn,
              !isAvailable && styles.bookBtnDisabled,
              pressed && isAvailable && styles.bookBtnPressed,
            ]}
          >
            <Text style={[styles.bookBtnText, !isAvailable && styles.bookBtnTextDisabled]}>
              {isAvailable ? 'PESAN' : isCharging ? 'CHARGING' : 'DISEWA'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.stroke,
    padding: spacing.md,
    marginBottom: spacing.base,
    shadowColor: '#1A2138',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
  },
  pressed: {
    opacity: 0.96,
  },
  mediaWrap: {
    width: '100%',
    height: 176,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  topOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    color: colors.text.primary,
  },
  badge360: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(26, 33, 56, 0.85)',
  },
  evPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.success,
  },
  evTag: {
    backgroundColor: 'rgba(31, 122, 77, 0.12)',
  },
  evTagText: {
    color: colors.success,
  },
  badge360Text: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 10,
    color: colors.text.white,
  },
  body: {
    paddingTop: spacing.md,
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  titleCol: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...typography.h3,
    fontSize: 17,
    lineHeight: 22,
  },
  subtitle: {
    ...typography.caption,
    color: colors.text.muted,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.secondaryButton,
  },
  ratingText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 11,
    color: colors.text.primary,
  },
  specRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  specText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    color: colors.text.secondary,
    letterSpacing: 0.3,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 10,
    color: colors.text.secondary,
    letterSpacing: 0.4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
  },
  priceBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  price: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 18,
    color: colors.text.primary,
  },
  priceUnit: {
    ...typography.caption,
    color: colors.text.muted,
  },
  bookBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  bookBtnDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  bookBtnPressed: {
    opacity: 0.88,
  },
  bookBtnText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 12,
    color: colors.text.white,
    letterSpacing: 0.8,
  },
  bookBtnTextDisabled: {
    color: colors.text.muted,
  },
});
