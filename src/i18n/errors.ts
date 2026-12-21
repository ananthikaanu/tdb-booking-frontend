import type { TFunction } from 'i18next'
import { ApiError } from '../api/mockApi'

export function translateError(t: TFunction, error: unknown): string {
  if (error instanceof ApiError) return t(`errors.${error.code}`, error.params)
  return t('errors.unknown')
}
