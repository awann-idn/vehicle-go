import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { TextField } from '../../components/TextField';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useAuth } from '../../features/auth/useAuth';
import { useUpdateMyProfile } from '../../hooks/useMitras';
import { pickAndCompressImage, uploadAvatar } from '../../lib/storage';
import { supabase } from '../../lib/supabase';

type Props = NativeStackScreenProps<RootStackParamList, 'RenterProfileEdit'>;

function ProfileForm({
  userId,
  initialName,
  initialPhone,
  initialAvatar,
  onSaved,
}: {
  userId: string;
  initialName: string;
  initialPhone: string;
  initialAvatar: string | null;
  onSaved: () => void;
}) {
  const { refreshProfile } = useAuth();
  const updateProfile = useUpdateMyProfile();
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatar);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const changeAvatar = async () => {
    try {
      const uri = await pickAndCompressImage([1, 1]);
      if (!uri) return;
      setUploadingAvatar(true);
      const storagePath = await uploadAvatar(userId, uri);
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: storagePath, updated_at: new Date().toISOString() })
        .eq('id', userId);
      if (error) throw new Error(error.message);
      setAvatarUrl(uri);
      await refreshProfile();
    } catch (error) {
      Alert.alert('Gagal mengganti foto', error instanceof Error ? error.message : 'Coba lagi.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const save = async () => {
    if (!fullName.trim()) {
      Alert.alert('Data belum lengkap', 'Nama lengkap wajib diisi.');
      return;
    }
    try {
      await updateProfile.mutateAsync({ userId, fullName, phone });
      await refreshProfile();
      onSaved();
      Alert.alert('Tersimpan', 'Profil berhasil diperbarui.');
    } catch (error) {
      Alert.alert('Gagal menyimpan', error instanceof Error ? error.message : 'Coba lagi.');
    }
  };

  return (
    <View style={styles.form}>
      <View style={styles.avatarRow}>
        <View style={styles.avatar}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} resizeMode="cover" />
          ) : (
            <Text style={styles.avatarFallback}>{(fullName || 'P').slice(0, 2).toUpperCase()}</Text>
          )}
        </View>
        <View style={styles.avatarInfo}>
          <Text style={styles.avatarTitle}>Foto Profil</Text>
          <Pressable onPress={changeAvatar} disabled={uploadingAvatar}>
            <Text style={styles.avatarAction}>{uploadingAvatar ? 'Mengunggah...' : 'Ganti Foto'}</Text>
          </Pressable>
        </View>
        {uploadingAvatar ? <ActivityIndicator color={colors.primary} /> : null}
      </View>
      <Text style={styles.subtitle}>Perbarui nama dan nomor kontak yang digunakan di Vehigo.</Text>
      <TextField label="Nama Lengkap" value={fullName} onChangeText={setFullName} />
      <TextField
        label="Nomor WhatsApp"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <PrimaryButton label="Simpan Perubahan" onPress={save} loading={updateProfile.isPending} />
    </View>
  );
}

export default function RenterProfileEditScreen({ navigation }: Props) {
  const { user, profile } = useAuth();

  return (
    <Screen scroll>
      <AppHeader title="Profil Saya" onBack={() => navigation.goBack()} />
      {user ? (
        <ProfileForm
          userId={user.id}
          initialName={profile?.full_name ?? ''}
          initialPhone={profile?.phone ?? ''}
          initialAvatar={profile?.avatar_url ?? null}
          onSaved={() => navigation.goBack()}
        />
      ) : (
        <Text style={styles.subtitle}>Silakan masuk ulang untuk mengubah profil.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.base,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
    marginTop: spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    ...typography.h3,
    color: colors.text.white,
  },
  avatarInfo: {
    flex: 1,
    gap: 4,
  },
  avatarTitle: {
    ...typography.bodySm,
    fontWeight: '700',
  },
  avatarAction: {
    ...typography.bodySm,
    color: colors.primary,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.text.secondary,
  },
});
