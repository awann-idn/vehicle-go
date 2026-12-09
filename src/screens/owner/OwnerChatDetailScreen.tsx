import React, { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AlertTriangle, Check, CheckCheck, Send } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { AppHeader } from '../../components/AppHeader';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useAuth } from '../../features/auth/useAuth';
import { useChatMessages, useChatThread, useSendMessage } from '../../hooks/useChat';
import { sendEmergencyRingBroadcast } from '../../api/emergency';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerChatDetail'>;

export default function OwnerChatDetailScreen({ navigation, route }: Props) {
  const { user, profile } = useAuth();
  const { data } = useChatMessages(route.params.id, user?.id);
  const { data: thread } = useChatThread(route.params.id, user?.id);
  const sendMessage = useSendMessage();
  const messages = data ?? [];
  const hasEmergency = messages.some((m) => m.kind === 'emergency');
  const [draft, setDraft] = useState('');
  const scrollViewRef = useRef<any>(null);

  const ringRenterInApp = () => {
    if (!user || !thread?.counterpartId) {
      Alert.alert('Tidak tersedia', 'Data penyewa belum termuat.');
      return;
    }
    void sendEmergencyRingBroadcast({
      chatId: route.params.id,
      senderId: user.id,
      senderName: profile?.full_name?.trim() || 'Mitra Vehigo',
      targetUserId: thread.counterpartId,
    });
    sendMessage.mutate({
      chatId: route.params.id,
      senderId: user.id,
      body: '🚨 [DARURAT] Mitra membunyikan dering darurat melalui aplikasi.',
      kind: 'emergency',
    });
    Alert.alert('Dering Dikirim', 'Dering darurat berbunyi di aplikasi penyewa.');
  };

  const send = async () => {
    const text = draft.trim();
    if (!text || sendMessage.isPending) return;
    setDraft('');

    if (!user) {
      Alert.alert('Login diperlukan', 'Silakan login untuk mengirim pesan.');
      return;
    }

    try {
      await sendMessage.mutateAsync({
        chatId: route.params.id,
        senderId: user.id,
        body: text,
        kind: 'text',
      });
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error) {
      setDraft(text);
      Alert.alert('Pesan gagal dikirim', error instanceof Error ? error.message : 'Coba lagi.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title={thread?.name ?? 'Chat Pelanggan'}
        onBack={() => navigation.goBack()}
        right={
          <Pressable style={styles.ringBtn} onPress={ringRenterInApp}>
            <AlertTriangle size={14} color={colors.danger} />
            <Text style={styles.ringBtnText}>Dering</Text>
          </Pressable>
        }
      />

      {hasEmergency ? (
        <View style={styles.emergencyBanner}>
          <AlertTriangle size={16} color={colors.text.white} />
          <Text style={styles.emergencyBannerText}>MODE CHAT DARURAT AKTIF</Text>
        </View>
      ) : null}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.messages}
          contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.md }}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 ? (
            <Text style={{ ...typography.caption, color: colors.text.muted, textAlign: 'center', marginTop: spacing.xl }}>
              Belum ada pesan. Balas atau kirim instruksi kepada penyewa di bawah.
            </Text>
          ) : (
            messages.map((message) => (
              <View
                key={message.id}
                style={[styles.bubble, message.fromMe ? styles.bubbleMe : styles.bubbleThem]}
              >
                <Text style={[styles.messageText, message.fromMe && styles.messageTextMe]}>
                  {message.text}
                </Text>
                <View style={styles.metaRow}>
                  <Text style={[styles.time, message.fromMe && styles.timeMe]}>{message.time}</Text>
                  {message.fromMe ? (
                    message.read ? (
                      <CheckCheck size={12} color={message.fromMe ? 'rgba(255,255,255,0.9)' : colors.text.muted} />
                    ) : (
                      <Check size={12} color={message.fromMe ? 'rgba(255,255,255,0.7)' : colors.text.muted} />
                    )
                  ) : null}
                </View>
              </View>
            ))
          )}
        </ScrollView>

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Tulis pesan ke penyewa..."
            placeholderTextColor={colors.text.muted}
            value={draft}
            onChangeText={setDraft}
            multiline
          />
          <Pressable style={styles.send} onPress={send} disabled={sendMessage.isPending}>
            <Send size={18} color={colors.text.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },
  messages: {
    flex: 1,
    gap: spacing.sm,
  },
  emergencyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.danger,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.base,
  },
  emergencyBannerText: {
    ...typography.caption,
    color: colors.text.white,
    fontFamily: 'Manrope_800ExtraBold',
    letterSpacing: 0.5,
  },
  ringBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(180, 35, 24, 0.1)',
  },
  ringBtnText: {
    ...typography.caption,
    fontFamily: 'Manrope_800ExtraBold',
    color: colors.danger,
  },
  bubble: {
    maxWidth: '82%',
    padding: spacing.md,
    borderRadius: 16,
    gap: 2,
  },
  bubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
  },
  bubbleThem: {
    alignSelf: 'flex-start',
    backgroundColor: colors.card,
  },
  messageText: {
    ...typography.bodySm,
    color: colors.text.primary,
  },
  messageTextMe: {
    color: colors.text.white,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 3,
  },
  time: {
    ...typography.caption,
    color: colors.text.muted,
    fontSize: 9,
    alignSelf: 'flex-end',
  },
  timeMe: {
    color: 'rgba(255,255,255,0.7)',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    ...typography.bodySm,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
