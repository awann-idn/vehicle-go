import { useEffect } from 'react';
import { useAuth } from '../features/auth/useAuth';
import { useOrders } from '../hooks/useOrders';
import { startActiveTripTracking, stopActiveTripTracking } from '../lib/locationTracker';

export function ActiveTripTracker() {
  const { user, profile } = useAuth();
  const isRenter = profile?.role === 'penyewa';
  const { data: orders = [] } = useOrders('renter', isRenter ? user?.id : undefined);

  const activeOrder = orders.find((o) => o.status === 'Berlangsung');

  useEffect(() => {
    if (!isRenter || !user?.id || !activeOrder?.vehicleId || !activeOrder?.mitraId) {
      void stopActiveTripTracking();
      return;
    }

    void startActiveTripTracking({
      orderId: activeOrder.id,
      vehicleId: activeOrder.vehicleId,
      renterId: user.id,
      mitraId: activeOrder.mitraId,
    });
  }, [
    activeOrder?.id,
    activeOrder?.mitraId,
    activeOrder?.vehicleId,
    isRenter,
    user?.id,
  ]);

  return null;
}
