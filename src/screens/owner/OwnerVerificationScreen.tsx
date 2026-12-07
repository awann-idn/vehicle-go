import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Building2, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Card } from '../../components/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useAuth } from '../../features/auth/useAuth';
import { fetchMyDocuments } from '../../api/documents';
import { fetchMyMitraProfile, submitMitraVerification } from '../../api/mitras';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerVerification'>;

const steps = [
  { icon: FileCheck2, title: 'Verifikasi KTP', body: 'Pastikan data sesuai identitas resmi.' },
  { icon: FileCheck2, title: 'Legalitas Usaha', body: 'Unggah NIB atau dokumen legalitas usaha.' },
  { icon: Building2, title: 'Profil Usaha', body: 'Nama usaha dan alamat harus lengkap.' },
];

const statusLabel: Record<string, string> = {
  pending: 'Menunggu verifikasi',
  verified: 'Terverifikasi',
  rejected: 'Ditolak',
};

export default function OwnerVerificationScreen({ navigation }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: documents = [] } = useQuery({
    queryKey: ['myDocuments', user?.id],
    queryFn: () => fetchMyDocuments(user?.id as string),
    enabled: !!user?.id,
  });
  const { data: mitraProfile } = useQuery({
    queryKey: ['myMitraProfile', user?.id],
    queryFn: () => fetchMyMitraProfile(user?.id as string),
    enabled: !!user?.id,
  });
  const ktp = documents.find((doc) => doc.kind === 'ktp');
  const nib = documents.find((doc) => doc.kind === 'nib');
  const profileComplete = Boolean(mitraProfile?.businessName && mitraProfile?.address);
  const verification = mitraProfile?.verification ?? 'pending';
  const submitVerification = useMutation({
    mutationFn: () => submitMitraVerification(user?.id as string),
    onError: (error) => {
      Alert.alert('Gagal mengirim verifikasi', error instanceof Error ? error.message : 'Coba lagi.');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myMitraProfile', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['myMitra'] });
      navigation.replace('OwnerApp');
      Alert.alert('Verifikasi terkirim', 'Dokumen Anda sedang ditinjau admin Vehigo.');
    },
  });

  const handleSubmit = () => {
    if (!ktp) {
      Alert.alert('Dokumen belum lengkap', 'Unggah KTP pada langkah registrasi sebelum mengirim verifikasi.');
      return;
    }
    if (!profileComplete) {
      Alert.alert('Profil usaha belum lengkap', 'Isi nama usaha dan alamat pada Profil Usaha terlebih dahulu.');
      return;
    }
    submitVerification.mutate();
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Keamanan Akun" onBack={() => navigation.goBack()} />

      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <ShieldCheck size={48} color={colors.text.white} />
        </View>
        <Text style={styles.title}>Verifikasi Identitas</Text>
        <Text style={styles.subtitle}>
          Bantu kami memastikan identitas Anda aman dan terpercaya di platform Vehigo.
        </Text>
      </View>

      <View style={styles.list}>
        {steps.map(({ icon: Icon, title, body }) => {
          const doc = title.includes('KTP') ? ktp : title.includes('Legalitas') ? nib : null;
          const done = title.includes('Profil Usaha') ? profileComplete : doc?.status === 'verified';
          return (
            <Card key={title} style={styles.item}>
              <View style={styles.itemIcon}>
                <Icon size={20} color={colors.primary} />
              </View>
              <View style={styles.itemText}>
                <Text style={styles.itemTitle}>{title}</Text>
                <Text style={styles.itemBody}>
                  {doc ? `${body} • ${statusLabel[doc.status]}` : title.includes('KTP') ? `${body} • Belum diunggah` : body}
                </Text>
              </View>
              {done ? <CheckCircle2 size={20} color={colors.success} /> : null}
            </Card>
          );
        })}
      </View>

      <View style={styles.uploadHint}>
        <FileCheck2 size={18} color={colors.text.muted} />
        <Text style={styles.uploadText}>
          Verifikasi memakai dokumen yang sudah Anda unggah saat registrasi. Admin akan meninjau
          berkas dan profil usaha Anda.
        </Text>
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          label={
            verification === 'verified'
              ? 'Terverifikasi'
              : verification === 'rejected'
                ? 'Kirim Ulang Verifikasi'
                : 'Kirim Verifikasi'
          }
          disabled={verification === 'verified' || submitVerification.isPending}
          loading={submitVerification.isPending}
          onPress={handleSubmit}
        />
        <Pressable style={styles.help} onPress={() => navigation.navigate('HelpCenter')}>
          <Text style={styles.helpText}>Mengalami kesulitan? Hubungi Kami</Text>
        </Pressable>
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
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.base,
  },
  heroIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.h2,
  },
  subtitle: {
    ...typography.bodySm,
    textAlign: 'center',
    color: colors.text.secondary,
  },
  list: {
    gap: spacing.md,
    marginTop: spacing.base,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    ...typography.bodySm,
    fontWeight: '700',
  },
  itemBody: {
    ...typography.caption,
    color: colors.text.muted,
  },
  uploadHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.base,
  },
  uploadText: {
    ...typography.caption,
    flex: 1,
    color: colors.text.muted,
  },
  footer: {
    marginTop: 'auto',
    gap: spacing.md,
  },
  help: {
    alignItems: 'center',
  },
  helpText: {
    ...typography.caption,
    color: colors.text.muted,
  },
});
