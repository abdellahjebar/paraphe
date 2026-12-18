import type { OpinionEffect } from '@/features/review/reviewerApi'
import type { StatusTone } from '@/components/dashboardblocks/status-label'

/*
 * Dates, times and counts as a reviewer in France reads them, in the time zone of their own device:
 * "4 janvier 2027", "14:31", "5 000".
 */
const DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const TIME = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })
const COUNT = new Intl.NumberFormat('fr-FR')

export const formatDate = (iso: string) => DATE.format(new Date(iso))
export const formatTime = (iso: string) => TIME.format(new Date(iso))
export const formatCount = (value: number) => COUNT.format(value)

const SIZE = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const SIZE_UNITS = ['o', 'Ko', 'Mo', 'Go']

/** A file size as a French reader counts it, in steps of 1 024: "940 Ko", "2,4 Mo". */
export function formatFileSize(bytes: number): string {
  let value = Math.max(0, bytes)
  let unit = 0
  while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${SIZE.format(unit === 0 ? value : Math.round(value * 10) / 10)} ${SIZE_UNITS[unit]}`
}

/** The colour an answer is written in, by what it does: the same for every project, whatever its labels. */
export const EFFECT_TONE: Record<OpinionEffect, StatusTone> = {
  APPROVING: 'good',
  APPROVING_WITH_RESERVES: 'warning',
  INFORMATIVE: 'info',
  BLOCKING: 'bad',
}
