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

/** The colour an answer is written in, by what it does: the same for every project, whatever its labels. */
export const EFFECT_TONE: Record<OpinionEffect, StatusTone> = {
  APPROVING: 'good',
  APPROVING_WITH_RESERVES: 'warning',
  INFORMATIVE: 'info',
  BLOCKING: 'bad',
}
