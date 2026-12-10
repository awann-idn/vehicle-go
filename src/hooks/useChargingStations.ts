import { useQuery } from '@tanstack/react-query';
import { fetchChargingStations } from '../api/chargingStations';

export function useChargingStations() {
  return useQuery({
    queryKey: ['chargingStations'],
    queryFn: fetchChargingStations,
    staleTime: 5 * 60 * 1000,
  });
}
