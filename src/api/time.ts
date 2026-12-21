import { TZDate } from '@date-fns/tz'
import { addDays, format } from 'date-fns'

export const IST = 'Asia/Kolkata'

export function istDate(date: Date | string = new Date()): string {
  return format(new TZDate(new Date(date), IST), 'yyyy-MM-dd')
}

export function istDateOffset(days: number, from: Date = new Date()): string {
  return format(addDays(new TZDate(from, IST), days), 'yyyy-MM-dd')
}

export function formatIstTime(iso: string): string {
  return format(new TZDate(iso, IST), 'hh:mm a')
}

export function formatIstDate(iso: string): string {
  return format(new TZDate(iso, IST), 'EEE, d MMM yyyy')
}
