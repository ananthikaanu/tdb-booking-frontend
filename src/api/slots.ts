import { isBefore } from 'date-fns'
import type { Slot, SlotStatus } from './types'

export function slotStatus(slot: Slot, now: Date = new Date()): SlotStatus {
  if (!isBefore(now, new Date(slot.startTime))) return 'started'
  if (slot.remaining <= 0) return 'full'
  return 'open'
}
