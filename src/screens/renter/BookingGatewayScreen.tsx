import React from 'react';
import { Alert, Linking, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MessageCircle, Smartphone } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Card } from '../../components/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { formatRupiah } from '../../lib/formatters';
import { useVehicle } from '../../hooks/useVehicles';
import { customerServiceWhatsAppUrl, hasCustomerServiceWhatsApp } from '../../lib/support';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingGateway'>;


export default function BookingGatewayScreen({ navigation, route }: Props) {
  const { data: vehicle } = useVehicle(route.params.vehicleId);

  const handleChatAdmin = async () => {
    if (!hasCustomerServiceWhatsApp()) {
      Alert.alert(
        'Chat Admin belum tersedia',
        'Nomor CS belum dikonfigurasi. Silakan lanjutkan pemesanan melalui aplikasi.'
      );
      return;
    }
    const unitInfo = vehicle
      ? `${vehicle.name} (${vehicle.plate}) - ${formatRupiah(vehicle.pricePerDay)}/hari`
      : `ID: ${route.params.vehicleId}`;
    const dateInfo =
      route.params.startDate && route.params.endDate
        ? ` untuk tanggal ${route.params.startDate} s/d ${route.params.endDate}`
        : '';
    const message = `Halo CS Vehigo, saya ingin konsultasi & pesan unit ${unitInfo}${dateInfo}.`;

    try {
      await Linking.openURL(customerServiceWhatsAppUrl(message));
    } catch {
      Alert.alert('WhatsApp Tidak Tersedia', 'Silakan coba lagi atau gunakan pemesanan via aplikasi.');
    }
  };

  return (
    <Screen scroll>
      <AppHeader title="Gateway Pemesanan" onBack={() => navigation.goBack()} />

      <Text style={styles.subtitle}>
        Pilih jalur pemesanan yang paling nyaman untuk Anda hari ini.
      </Text>

      <Card style={styles.option}>
        <View style={{ alignSelf: 'flex-end', backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginBottom: 6 }}>
          <Text style={{ fontSize: 10, fontWeight: '800', color: colors.text.white }}>DIREKOMENDASIKAN</Text>
        </View>
        <View style={styles.optionIcon}>
          <Smartphone size={24} color={colors.text.white} />
        </View>
        <Text style={styles.optionTitle}>Pesan melalui Aplikasi</Text>
        <Text style={styles.optionBody}>
          Proses instan, otomatisasi jadwal, dan pantau status kendaraan secara real-time
          langsung dari aplikasi.
        </Text>
        <PrimaryButton
          label="Lanjutkan via Aplikasi"
          onPress={() =>
            navigation.navigate('BookingIdentity', {
              vehicleId: route.params.vehicleId,
              startDate: route.params.startDate,
              endDate: route.params.endDate,
            })
          }
        />
      </Card>

      <Card style={styles.optionAlt}>
        <View style={styles.optionIconAlt}>
          <MessageCircle size={24} color={colors.primary} />
        </View>
        <Text style={styles.optionTitleAlt}>Pesan via WhatsApp</Text>
        <Text style={styles.optionBody}>
          Butuh bantuan? Hubungi admin kami untuk konsultasi unit, nego harga, atau
          pertanyaan khusus lainnya.
        </Text>
        <PrimaryButton label="Chat Admin" variant="secondary" onPress={handleChatAdmin} />
      </Card>

      <Text style={styles.terms} onPress={() => navigation.navigate('Terms')}>
        Dengan melanjutkan Anda menyetujui Syarat & Ketentuan Vehigo.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    ...typography.bodySm,
    color: colors.text.secondary,
    marginBottom: spacing.base,
  },
  option: {
    gap: spacing.sm,
    backgroundColor: colors.surface,
    marginBottom: spacing.base,
  },
  optionAlt: {
    gap: spacing.sm,
    backgroundColor: colors.surface,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconAlt: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.secondaryButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: {
    ...typography.h3,
  },
  optionTitleAlt: {
    ...typography.h3,
  },
  optionBody: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 17,
    marginBottom: spacing.sm,
  },
  terms: {
    ...typography.caption,
    color: colors.text.muted,
    textAlign: 'center',
    marginTop: spacing.base,
  },
});
