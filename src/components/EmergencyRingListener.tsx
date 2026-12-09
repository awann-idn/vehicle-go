import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, MessageCircle, PhoneOff } from 'lucide-react-native';
import { useAuth } from '../features/auth/useAuth';
import { EmergencyRingPayload, subscribeEmergencyRing } from '../api/emergency';
import {
  setupWebAudioUnlock,
  startEmergencyAlarm,
  stopEmergencyAlarm,
} from '../lib/emergencyAlarm';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

type Props = {
  onOpenChat: (chatId: string, role?: string) => void;
};

export function EmergencyRingListener({ onOpenChat }: Props) {
  const { user, profile } = useAuth();
  const [incoming, setIncoming] = useState<EmergencyRingPayload | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setupWebAudioUnlock();
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    const dismiss = () => {
      if (autoStopRef.current) {
        clearTimeout(autoStopRef.current);
        autoStopRef.current = null;
      }
      stopEmergencyAlarm();
      setIncoming(null);
    };

    const unsub = subscribeEmergencyRing(
      user.id,
      (payload) => {
        setIncoming((prev) => {
          if (prev?.chatId === payload.chatId && prev.senderName !== 'Pengguna Vehigo') {
            return prev;
          }
          return payload;
        });
        startEmergencyAlarm();
        if (autoStopRef.current) clearTimeout(autoStopRef.current);
        autoStopRef.current = setTimeout(dismiss, 20000);
      },
      (chatId) => {
        setIncoming((prev) => {
          if (prev && prev.chatId === chatId) {
            stopEmergencyAlarm();
            if (autoStopRef.current) {
              clearTimeout(autoStopRef.current);
              autoStopRef.current = null;
            }
            return null;
          }
          return prev;
        });
      }
    );

    return () => {
      dismiss();
      unsub();
    };
  }, [user?.id]);

  const handleDismiss = () => {
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    stopEmergencyAlarm();
    setIncoming(null);
  };

  const handleAnswer = () => {
    if (!incoming) return;
    const targetChatId = incoming.chatId;
    handleDismiss();
    onOpenChat(targetChatId, profile?.role ?? undefined);
  };

  return (
    <Modal visible={!!incoming} transparent animationType="fade" onRequestClose={handleDismiss}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <AlertTriangle size={34} color={colors.text.white} />
          </View>
          <Text style={styles.badgeText}>DERING DARURAT MASUK</Text>
          <Text style={styles.senderName}>{incoming?.senderName || 'Pengguna Vehigo'}</Text>
          <Text style={styles.desc}>
            {incoming?.orderCode
              ? `Panggilan darurat terkait pesanan ${incoming.orderCode}. Segera buka obrolan untuk merespons.`
              : 'Membunyikan dering darurat melalui aplikasi. Segera buka ruang obrolan.'}
          </Text>

          <View style={styles.actions}>
            <Pressable style={styles.answerBtn} onPress={handleAnswer}>
              <MessageCircle size={18} color={colors.text.white} />
              <Text style={styles.answerText}>Buka Chat</Text>
            </Pressable>
            <Pressable style={styles.dismissBtn} onPress={handleDismiss}>
              <PhoneOff size={18} color={colors.danger} />
              <Text style={styles.dismissText}>Matikan Dering</Text>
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
    backgroundColor: 'rgba(180, 35, 24, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: 28,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 11,
    color: colors.danger,
    letterSpacing: 1,
  },
  senderName: {
    ...typography.h2,
    textAlign: 'center',
    color: colors.text.primary,
  },
  desc: {
    ...typography.bodySm,
    textAlign: 'center',
    color: colors.text.secondary,
  },
  actions: {
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  answerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  answerText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 14,
    color: colors.text.white,
  },
  dismissBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#FEE4E2',
  },
  dismissText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 14,
    color: colors.danger,
  },
});
