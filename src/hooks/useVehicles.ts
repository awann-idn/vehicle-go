import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { createDebouncer } from '../lib/debounce';
import {
  fetchVehicles,
  fetchVehicleById,
  fetchVehiclePhotos,
  createVehicle,
  updateVehicle,
  updateVehicleStatus,
  updateVehicleBatteryStatus,
  subscribeToVehicles,
  EvWriteFields,
} from '../api/vehicles';

export function useVehicles(mitraId?: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const refresh = createDebouncer(() => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    });
    const unsubscribe = subscribeToVehicles(refresh);
    return () => {
      refresh.cancel();
      unsubscribe();
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['vehicles', mitraId ?? 'all'],
    queryFn: () => fetchVehicles(mitraId),
  });
}

export function useVehicle(id: string) {
  return useQuery({
    queryKey: ['vehicles', id],
    queryFn: () => fetchVehicleById(id),
    enabled: !!id,
  });
}

export function useCreateVehicle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createVehicle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useUpdateVehicle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      name: string;
      plate: string;
      year?: number;
      price_per_day: number;
      transmission: string;
      seats?: number;
      vehicle_type?: 'mobil' | 'motor';
      location?: string;
      description?: string;
    } & EvWriteFields) => updateVehicle(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useUpdateVehicleStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: 'tersedia' | 'disewa' | 'charging' | 'maintenance';
    }) => updateVehicleStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useUpdateVehicleBatteryStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      battery_soc_percent,
      estimated_range_km,
      status,
    }: {
      id: string;
      battery_soc_percent: number;
      estimated_range_km: number;
      status?: 'tersedia' | 'charging';
    }) => updateVehicleBatteryStatus(id, { battery_soc_percent, estimated_range_km, status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useVehiclePhotos(vehicleId: string) {
  return useQuery({
    queryKey: ['vehiclePhotos', vehicleId],
    queryFn: () => fetchVehiclePhotos(vehicleId),
    enabled: !!vehicleId,
  });
}
