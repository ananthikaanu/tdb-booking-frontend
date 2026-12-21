import { TZDate } from '@date-fns/tz'
import { addDays, format } from 'date-fns'
import { enIN } from 'date-fns/locale'

export const IST = 'Asia/Kolkata'

export function istDate(date: Date | string = new Date()): string {
  return format(new TZDate(new Date(date), IST), 'yyyy-MM-dd')
}

export function istDateOffset(days: number, from: Date = new Date()): string {
  return format(addDays(new TZDate(from, IST), days), 'yyyy-MM-dd')
}

export function formatIstTime(iso: string, language: string = 'en'): string {
  if (language === 'ml') {
    return new Intl.DateTimeFormat('ml-IN', { hour: '2-digit', minute: '2-digit', timeZone: IST }).format(new Date(iso))
  }
  return format(new TZDate(iso, IST), 'hh:mm a', { locale: enIN })
}

export function formatIstDay(date: string, language: string = 'en'): string {
  const noon = new Date(`${date}T12:00:00Z`)
  if (language === 'ml') return new Intl.DateTimeFormat('ml-IN', { dateStyle: 'full', timeZone: IST }).format(noon)
  return format(new TZDate(noon, IST), 'EEEE, d MMMM yyyy', { locale: enIN })
}

export function formatIstDate(iso: string, language: string = 'en'): string {
  if (language === 'ml') {
    return new Intl.DateTimeFormat('ml-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: IST }).format(new Date(iso))
  }
  return format(new TZDate(iso, IST), 'EEE, d MMM yyyy', { locale: enIN })
}
