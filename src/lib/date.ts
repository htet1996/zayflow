// Date helpers built on date-fns, with Burmese-friendly formatting.
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subDays,
  isToday,
  isYesterday,
  differenceInCalendarDays,
  format,
} from 'date-fns'
import type { Language } from './types'

const MY_MONTHS = [
  'ဇန်နဝါရီ', 'ဖေဖော်ဝါရီ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်',
  'ဇူလိုင်', 'သြဂုတ်', 'စက်တင်ဘာ', 'အောက်တိုဘာ', 'နိုဝင်ဘာ', 'ဒီဇင်ဘာ',
]

const MY_DIGITS = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉']
function myNum(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => MY_DIGITS[Number(d)])
}

export function todayStart(): number {
  return startOfDay(new Date()).getTime()
}
export function todayEnd(): number {
  return endOfDay(new Date()).getTime()
}
export function dayStart(ts: number): number {
  return startOfDay(ts).getTime()
}
export function dayEnd(ts: number): number {
  return endOfDay(ts).getTime()
}

export interface Range {
  start: number
  end: number
}

export function rangeToday(): Range {
  return { start: todayStart(), end: todayEnd() }
}
export function rangeThisWeek(): Range {
  const now = new Date()
  return {
    start: startOfWeek(now, { weekStartsOn: 1 }).getTime(),
    end: endOfWeek(now, { weekStartsOn: 1 }).getTime(),
  }
}
export function rangeThisMonth(): Range {
  const now = new Date()
  return { start: startOfMonth(now).getTime(), end: endOfMonth(now).getTime() }
}
export function rangeLastNDays(n: number): Range {
  const now = new Date()
  return { start: startOfDay(subDays(now, n - 1)).getTime(), end: endOfDay(now).getTime() }
}

export function inRange(ts: number, r: Range): boolean {
  return ts >= r.start && ts <= r.end
}

export function formatDate(ts: number, lang: Language = 'my'): string {
  const d = new Date(ts)
  if (lang === 'my') {
    return `${myNum(d.getDate())} ${MY_MONTHS[d.getMonth()]} ${myNum(d.getFullYear())}`
  }
  return format(d, 'd MMM yyyy')
}

export function formatDateInput(ts: number): string {
  return format(new Date(ts), 'yyyy-MM-dd')
}

export function formatTime(ts: number, lang: Language = 'my'): string {
  const t = format(new Date(ts), 'h:mm a')
  return lang === 'my' ? myNum(t).replace('AM', 'AM').replace('PM', 'PM') : t
}

export function formatDateTime(ts: number, lang: Language = 'my'): string {
  return `${formatDate(ts, lang)} • ${formatTime(ts, lang)}`
}

// Friendly relative label for activity feeds and due dates.
export function formatRelative(ts: number, lang: Language = 'my'): string {
  const d = new Date(ts)
  if (isToday(d)) return lang === 'my' ? 'ယနေ့' : 'Today'
  if (isYesterday(d)) return lang === 'my' ? 'မနေ့က' : 'Yesterday'
  const diff = differenceInCalendarDays(new Date(), d)
  if (lang === 'my') {
    if (diff > 0) return `${myNum(diff)} ရက်က`
    return `${myNum(Math.abs(diff))} ရက်အကြာ`
  }
  if (diff > 0) return `${diff} days ago`
  return `in ${Math.abs(diff)} days`
}

// For due dates: returns days overdue (positive) or remaining (negative).
export function daysOverdue(dueTs: number): number {
  return differenceInCalendarDays(new Date(), new Date(dueTs))
}
