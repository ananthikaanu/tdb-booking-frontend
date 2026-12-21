import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createBooking, getSlots, getTemples } from './mockApi'

export const queryKeys = {
  temples: ['temples'] as const,
  slots: (templeId: string, date: string) => ['slots', templeId, date] as const,
}

export function useTemples() {
  return useQuery({ queryKey: queryKeys.temples, queryFn: getTemples, staleTime: Infinity })
}

export function useSlots(templeId: string, date: string) {
  return useQuery({
    queryKey: queryKeys.slots(templeId, date),
    queryFn: () => getSlots(templeId, date),
    enabled: Boolean(templeId && date),
  })
}

export function useCreateBooking() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createBooking,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['slots'] }),
  })
}
