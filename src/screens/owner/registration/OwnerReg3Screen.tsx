import React, { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import { LocateFixed, MapPin, X } from 'lucide-react-native';
import { RootStackParamList } from '../../../navigation/types';
import { TextField } from '../../../components/TextField';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { typography } from '../../../theme/typography';
import { RegistrationLayout } from './RegistrationLayout';
import { useRegistrationStore } from '../../../features/owner/registrationStore';
import { getPalembangZoneStatus } from '../../../lib/geofence';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerReg3'>;



export default function OwnerReg3Screen({ navigation }: Props) {
  const address = useRegistrationStore((state) => state.address);
  const latitude = useRegistrationStore((state) => state.latitude);
  const longitude = useRegistrationStore((state) => state.longitude);
  const operatingHours = useRegistrationStore((state) => state.operatingHours);
  const terms = useRegistrationStore((state) => state.terms);
  const updateRegistration = useRegistrationStore((state) => state.update);
  const [termsVisible, setTermsVisible] = useState(false);
  const [locating, setLocating] = useState(false);

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Izin lokasi ditolak', 'Aktifkan izin lokasi agar titik showroom dapat tampil di peta penyewa.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      updateRegistration({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
    } catch (error) {
      Alert.alert('Gagal mengambil lokasi', error instanceof Error ? error.message : 'Coba lagi.');
    } finally {
      setLocating(false);
    }
  };

  const zoneInfo =
    latitude !== null && longitude !== null
      ? getPalembangZoneStatus(latitude, longitude)
      : null;

  return (
    <RegistrationLayout
      step={3}
      heading="Informasi Usaha"
      subheading="Lengkapi form informasi di bawah ini dengan jelas agar dapat meningkatkan transparansi kepada penyewa."
      onBack={() => navigation.goBack()}
      onNext={() => {
        if (!address.trim()) {
          alert('Alamat usaha wajib diisi.');
          return;
        }
        navigation.navigate('OwnerReg4');
      }}
    >
      <TextField
        label="Alamat Lengkap Usaha"
        placeholder="Jl. Talang Kelapa, Alang-Alang Lebar, Palembang - 30153"
        multiline
        value={address}
        onChangeText={(value) => updateRegistration({ address: value })}
        style={styles.multiline}
      />

      <Text style={styles.label}>TITIK KOORDINAT (MAP VIEW)</Text>
      <View style={styles.map}>
        <MapPin size={40} color={colors.primary} />
        <Text style={styles.mapText}>
          {latitude !== null && longitude !== null
            ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)} (${zoneInfo?.label ?? 'Palembang'})`
            : 'Palembang, Sumatera Selatan (Belum ditandai)'}
        </Text>
        <Pressable
          style={styles.locateButton}
          onPress={handleUseCurrentLocation}
          disabled={locating}
        >
          {locating ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <LocateFixed size={14} color={colors.primary} />
          )}
          <Text style={styles.locateText}>
            {locating ? 'MENGAMBIL KOORDINAT...' : 'GUNAKAN LOKASI SAAT INI'}
          </Text>
        </Pressable>
      </View>

      <Text style={styles.label}>JAM OPERASIONAL</Text>
      <View style={styles.hoursList}>
        {operatingHours.map((hour) => (
          <View key={hour.dayOfWeek} style={styles.hourRow}>
            <Text style={styles.hourLabel}>{['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][hour.dayOfWeek]}</Text>
            <Switch value={hour.isOpen} onValueChange={(value) => updateRegistration({ operatingHours: operatingHours.map((item) => item.dayOfWeek === hour.dayOfWeek ? { ...item, isOpen: value } : item) })} />
            <Text style={styles.hourText}>{hour.isOpen ? `${hour.openTime} - ${hour.closeTime}` : 'CLOSED'}</Text>
          </View>
        ))}
      </View>

      <Pressable style={styles.termsButton} onPress={() => setTermsVisible(true)}>
        <Text style={styles.termsButtonText}>Atur Syarat & Ketentuan Rental</Text>
      </Pressable>

      <Modal visible={termsVisible} transparent animationType="slide" onRequestClose={() => setTermsVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Syarat & Ketentuan</Text>
              <Pressable onPress={() => setTermsVisible(false)} hitSlop={10}>
                <X size={20} color={colors.text.primary} />
              </Pressable>
            </View>
            <Text style={styles.modalSubtitle}>
              Lengkapi syarat dan ketentuan rental Anda agar penyewa memahami aturan sebelum
              melakukan pemesanan.
            </Text>
            <ScrollView style={styles.modalBody}>
              {terms.map((item, index) => (
                <View key={item.title} style={styles.termRow}>
                  <Text style={styles.termIndex}>{index + 1}.</Text>
                  <View style={styles.termInputWrap}>
                    <Text style={styles.termTitle}>{item.title}</Text>
                    <TextInput
                      style={styles.termInput}
                      placeholder="Jelaskan ketentuan ini"
                      value={item.body}
                      onChangeText={(body) => updateRegistration({ terms: terms.map((term, termIndex) => termIndex === index ? { ...term, body } : term) })}
                      multiline
                    />
                  </View>
                </View>
              ))}
            </ScrollView>
            <Pressable style={styles.modalSave} onPress={() => setTermsVisible(false)}>
              <Text style={styles.modalSaveText}>Simpan S&K</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </RegistrationLayout>
  );
}

const styles = StyleSheet.create({
  multiline: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  label: {
    ...typography.label,
    color: colors.text.secondary,
  },
  map: {
    height: 180,
    borderRadius: 18,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  mapText: {
    ...typography.bodySm,
    fontWeight: '600',
    color: colors.primary,
  },
  locateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locateText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  hoursList: { gap: spacing.sm },
  hourRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: 10, backgroundColor: colors.surface },
  hourLabel: { ...typography.bodySm, width: 62, fontWeight: '700' },
  hourText: { ...typography.caption, color: colors.text.muted, flex: 1, textAlign: 'right' },
  termInputWrap: { flex: 1, gap: 4 },
  termTitle: { ...typography.caption, fontWeight: '700', color: colors.primary },
  termInput: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.sm, ...typography.caption, color: colors.text.primary },
  termsButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.secondaryButton,
  },
  termsButtonText: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.primary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26,33,56,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    gap: spacing.md,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    ...typography.h3,
  },
  modalSubtitle: {
    ...typography.bodySm,
    color: colors.text.secondary,
  },
  modalBody: {
    maxHeight: 320,
  },
  termRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  termIndex: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.primary,
  },
  termText: {
    ...typography.bodySm,
    flex: 1,
    color: colors.text.secondary,
  },
  modalSave: {
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    ...typography.button,
    color: colors.text.white,
  },
});
