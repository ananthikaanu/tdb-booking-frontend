import { isBefore } from 'date-fns'
import type { Slot, SlotStatus } from './types'

export function hasStarted(startTime: string, now: Date = new Date()): boolean {
  return !isBefore(now, new Date(startTime))
}

export function slotStatus(slot: Slot, now: Date = new Date()): SlotStatus {
  if (hasStarted(slot.startTime, now)) return 'started'
  if (slot.remaining <= 0) return 'full'
  return 'open'
}
