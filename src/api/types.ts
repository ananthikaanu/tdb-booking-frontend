export type Temple = {
  id: string
  name: string
}

export type Slot = {
  id: string
  templeId: string
  date: string
  startTime: string
  capacity: number
  remaining: number
}

export type BookingStatus = 'confirmed' | 'cancelled'

export type Booking = {
  id: string
  slotId: string
  templeId: string
  name: string
  phone: string
  tickets: number
  status: BookingStatus
  createdAt: string
}

export type BookingDetails = Booking & {
  templeName: string
  date: string
  startTime: string
}

export type BookingRequest = {
  slotId: string
  name: string
  phone: string
  tickets: number
}

export type SlotStatus = 'open' | 'full' | 'started'
