import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchMitraFleetLocations,
  fetchMyTripLocation,
  subscribeToTripLocations,
  upsertTripLocation,
} from '../api/tracking';
import { createDebouncer } from '../lib/debounce';

export function useMyTripLocation(orderId?: string, renterId?: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!orderId || !renterId) return;
    const refresh = createDebouncer(() => {
      queryClient.invalidateQueries({ queryKey: ['trip-location', orderId] });
    });
    const unsub = subscribeToTripLocations('renter_id', renterId, refresh);
    return () => {
      refresh.cancel();
      unsub();
    };
  }, [orderId, queryClient, renterId]);

  return useQuery({
    queryKey: ['trip-location', orderId],
    queryFn: () => fetchMyTripLocation(orderId!),
    enabled: !!orderId,
    refetchInterval: 20000,
  });
}

export function useMitraFleetLocations(mitraId?: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!mitraId) return;
    const refresh = createDebouncer(() => {
      queryClient.invalidateQueries({ queryKey: ['fleet-locations', mitraId] });
    });
    const unsub = subscribeToTripLocations('mitra_id', mitraId, refresh);
    return () => {
      refresh.cancel();
      unsub();
    };
  }, [mitraId, queryClient]);

  return useQuery({
    queryKey: ['fleet-locations', mitraId],
    queryFn: () => fetchMitraFleetLocations(mitraId!),
    enabled: !!mitraId,
    refetchInterval: 15000,
  });
}

export function useUpsertTripLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: upsertTripLocation,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['trip-location', variables.orderId] });
    },
  });
}
