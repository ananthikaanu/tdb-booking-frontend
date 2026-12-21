import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cancelBooking, createBooking, getBookings, getSlots, getTemples } from './mockApi'
import type { BookingDetails, BookingRequest } from './types'

export const queryKeys = {
  temples: ['temples'] as const,
  slots: (templeId: string, date: string) => ['slots', templeId, date] as const,
  bookings: (phone: string) => ['bookings', phone] as const,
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

export function useBookings(phone: string) {
  return useQuery({
    queryKey: queryKeys.bookings(phone),
    queryFn: () => getBookings(phone),
    enabled: Boolean(phone),
  })
}

export function useCancelBooking(phone: string) {
  const queryClient = useQueryClient()
  const key = queryKeys.bookings(phone)
  return useMutation({
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onMutate: async (bookingId) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<BookingDetails[]>(key)
      queryClient.setQueryData<BookingDetails[]>(key, (bookings) =>
        bookings?.map((booking) => (booking.id === bookingId ? { ...booking, status: 'cancelled' } : booking)),
      )
      return { previous }
    },
    onError: (_error, _bookingId, context) => {
      queryClient.setQueryData(key, context?.previous)
    },
    onSettled: () =>
      Promise.all([queryClient.invalidateQueries({ queryKey: key }), queryClient.invalidateQueries({ queryKey: ['slots'] })]),
  })
}
