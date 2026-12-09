import { supabase } from '../lib/supabase';

export type EmergencyRingPayload = {
  chatId: string;
  senderId: string;
  senderName: string;
  targetUserId: string;
  orderCode?: string;
};

export async function sendEmergencyRingBroadcast(
  payload: EmergencyRingPayload
): Promise<void> {
  const channelName = `emergency-ring:${payload.targetUserId}`;
  const channel = supabase.channel(channelName);

  await new Promise<void>((resolve) => {
    const timeout = setTimeout(() => {
      void supabase.removeChannel(channel);
      resolve();
    }, 2500);

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void channel
          .send({
            type: 'broadcast',
            event: 'ring_start',
            payload,
          })
          .finally(() => {
            clearTimeout(timeout);
            setTimeout(() => {
              void supabase.removeChannel(channel);
              resolve();
            }, 250);
          });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timeout);
        void supabase.removeChannel(channel);
        resolve();
      }
    });
  });
}

export async function stopEmergencyRingBroadcast(
  targetUserId: string,
  chatId: string
): Promise<void> {
  const channel = supabase.channel(`emergency-ring:${targetUserId}`);
  await new Promise<void>((resolve) => {
    const timeout = setTimeout(() => {
      void supabase.removeChannel(channel);
      resolve();
    }, 1500);

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void channel
          .send({
            type: 'broadcast',
            event: 'ring_stop',
            payload: { chatId },
          })
          .finally(() => {
            clearTimeout(timeout);
            setTimeout(() => {
              void supabase.removeChannel(channel);
              resolve();
            }, 200);
          });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timeout);
        void supabase.removeChannel(channel);
        resolve();
      }
    });
  });
}

export function subscribeEmergencyRing(
  userId: string,
  onRingStart: (payload: EmergencyRingPayload) => void,
  onRingStop: (chatId: string) => void
) {
  const broadcastChannel = supabase
    .channel(`emergency-ring:${userId}`)
    .on('broadcast', { event: 'ring_start' }, ({ payload }) => {
      if (payload && typeof payload.chatId === 'string') {
        onRingStart(payload as EmergencyRingPayload);
      }
    })
    .on('broadcast', { event: 'ring_stop' }, ({ payload }) => {
      if (payload && typeof payload.chatId === 'string') {
        onRingStop(payload.chatId);
      }
    })
    .subscribe();

  const dbChannel = supabase
    .channel(`emergency-messages:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
      },
      (eventPayload) => {
        const row = eventPayload.new as {
          chat_id?: string;
          sender_id?: string;
          kind?: string;
        };
        if (
          row?.kind === 'emergency' &&
          row.chat_id &&
          row.sender_id &&
          row.sender_id !== userId
        ) {
          onRingStart({
            chatId: row.chat_id,
            senderId: row.sender_id,
            senderName: 'Pengguna Vehigo',
            targetUserId: userId,
          });
        }
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(broadcastChannel);
    void supabase.removeChannel(dbChannel);
  };
}
