import { useQuery } from '@tanstack/react-query';
import { fetchUnavailableDates } from '../api/availability';

export function useVehicleAvailability(
  vehicleIds: string[],
  startDate?: string,
  endDate?: string
) {
  return useQuery({
    queryKey: ['vehicleAvailability', startDate, endDate, vehicleIds.join(',')],
    queryFn: async () => {
      const results = await Promise.all(
        vehicleIds.map(async (id) => {
          const dates = await fetchUnavailableDates(id, startDate as string, endDate as string);
          return dates.length > 0 ? id : null;
        })
      );
      return results.filter((id): id is string => Boolean(id));
    },
    enabled: Boolean(startDate && endDate && vehicleIds.length),
    staleTime: 60_000,
  });
}
