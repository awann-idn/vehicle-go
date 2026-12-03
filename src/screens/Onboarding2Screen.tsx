import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Check } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { PrimaryButton } from '../components/PrimaryButton';
import { OnboardingHeader, PageDots } from '../components/OnboardingBits';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding2'>;

const perks = [
  'Akses ribuan pilihan kendaraan berkualitas dan mitra rental terpercaya',
  'Dapatkan laporan dan grafik analitik otomatis dari hasil penyewaan kendaraan Anda',
];

export default function Onboarding2Screen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <OnboardingHeader onSkip={() => navigation.navigate('Login')} />

      <View style={styles.illustration}>
        <Image
          source={require('../../assets/screens/car_onboarding2.png')}
          style={styles.photo}
          resizeMode="cover"
        />
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>
          Sewa Kendaraan{'\n'}atau <Text style={styles.titleMuted}>Jadi Pemilik?</Text>
        </Text>
        <Text style={styles.body}>
          Butuh kendaraan untuk perjalanan? Atau punya kendaraan yang ingin disewakan? Di
          Vehigo, Anda bisa melakukan keduanya dengan mudah!
        </Text>

        <View style={styles.perks}>
          {perks.map((perk) => (
            <View key={perk} style={styles.perkRow}>
              <View style={styles.check}>
                <Check size={14} color={colors.success} />
              </View>
              <Text style={styles.perkText}>{perk}</Text>
            </View>
          ))}
        </View>

        <PageDots total={3} active={1} />

        <View style={styles.actions}>
          <PrimaryButton
            label="< KEMBALI"
            variant="secondary"
            onPress={() => navigation.goBack()}
            style={styles.actionButton}
          />
          <PrimaryButton
            label="LANJUT"
            onPress={() => navigation.navigate('Onboarding3')}
            style={styles.actionButton}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.base,
  },
  illustration: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    width: '100%',
    height: 190,
    borderRadius: 20,
  },
  content: {
    gap: spacing.base,
    alignItems: 'center',
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
    color: colors.primary,
  },
  titleMuted: {
    color: colors.text.muted,
  },
  body: {
    ...typography.bodySm,
    textAlign: 'center',
    color: colors.text.secondary,
  },
  perks: {
    gap: spacing.sm,
    width: '100%',
  },
  perkRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkText: {
    ...typography.caption,
    flex: 1,
    color: colors.text.secondary,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
  actionButton: {
    flex: 1,
  },
});
