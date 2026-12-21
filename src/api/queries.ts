import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createBooking, getSlots, getTemples } from './mockApi'
import type { BookingRequest } from './types'

export const queryKeys = {
  temples: ['temples'] as const,
  slots: (templeId: string, date: string) => ['slots', templeId, date] as const,
}

export type CreateBookingVariables = {
  request: BookingRequest
  idempotencyKey: string
}

export function useTemples() {
  return useQuery({ queryKey: queryKeys.temples, queryFn: getTemples, staleTime: Infinity })
}

export function useSlots(templeId: string, date: string) {
  return useQuery({
    queryKey: queryKeys.slots(templeId, date),
    queryFn: ({ signal }) => getSlots(templeId, date, signal),
    enabled: Boolean(templeId && date),
  })
}

export function useCreateBooking() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ request, idempotencyKey }: CreateBookingVariables) => createBooking(request, { idempotencyKey }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['slots'] }),
  })
}
