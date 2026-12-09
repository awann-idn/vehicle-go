import { useEffect, useMemo } from 'react';
import { useAuth } from '../features/auth/useAuth';
import { useOrders } from '../hooks/useOrders';
import {
  ActiveTripMeta,
  startActiveTripTracking,
  stopActiveTripTracking,
} from '../lib/locationTracker';

export function ActiveTripTracker() {
  const { user, profile } = useAuth();
  const isRenter = profile?.role === 'penyewa';
  const { data: orders = [] } = useOrders('renter', isRenter ? user?.id : undefined);

  const activeKey = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'Berlangsung' && !!o.vehicleId && !!o.mitraId)
        .map((o) => `${o.id}:${o.vehicleId}:${o.mitraId}`)
        .sort()
        .join('|'),
    [orders]
  );

  useEffect(() => {
    if (!isRenter || !user?.id || !activeKey) {
      void stopActiveTripTracking();
      return;
    }

    const metas: ActiveTripMeta[] = activeKey.split('|').map((entry) => {
      const [orderId, vehicleId, mitraId] = entry.split(':');
      return {
        orderId,
        vehicleId,
        renterId: user.id,
        mitraId,
      };
    });

    void startActiveTripTracking(metas);
  }, [activeKey, isRenter, user?.id]);

  return null;
}
