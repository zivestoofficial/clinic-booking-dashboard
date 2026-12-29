import type { Appointment, Draft, Filters } from '../types'

export const OPENS = '09:00'
export const LAST_START = '16:30'
export const SLOT_MINUTES = 30

export type Errors = Partial<Record<keyof Draft, string>>

/** The local calendar day. toISOString() would give the UTC day, which can be yesterday or tomorrow. */
export function toISODate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

export function formatDay(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function filterAppointments(list: Appointment[], filters: Filters): Appointment[] {
  const text = filters.search.trim().toLowerCase()
  const digits = text.replace(/\s/g, '')
  return list
    .filter(
      (a) =>
        (!filters.doctor || a.doctor === filters.doctor) &&
        (!filters.status || a.status === filters.status) &&
        (!text || a.patient.toLowerCase().includes(text) || a.phone.replace(/\s/g, '').includes(digits)),
    )
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
}

export function paginate<T>(items: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(1, page), pages)
  return { rows: items.slice((current - 1) * size, current * size), page: current, pages }
}

export function validate(draft: Draft, existing: Appointment[], today: string, ownId?: string): Errors {
  const errors: Errors = {}
  if (!draft.patient.trim()) errors.patient = "Enter the patient's name."
  if (!/^\+?[\d\s-]{7,}$/.test(draft.phone.trim())) {
    errors.phone = 'Enter a phone number with at least 7 digits.'
  }
  if (!draft.doctor) errors.doctor = 'Choose a doctor.'
  if (!draft.reason.trim()) errors.reason = 'Enter a reason for the visit.'

  if (!draft.date) errors.date = 'Choose a date.'
  else if (draft.date < today) errors.date = 'Choose today or a later date.'

  if (!draft.time) errors.time = 'Choose a time.'
  else if (draft.time < OPENS || draft.time > LAST_START) {
    errors.time = `Choose a time from ${OPENS} to ${LAST_START}.`
  } else {
    const clash = existing.find(
      (a) =>
        a.id !== ownId &&
        a.status !== 'cancelled' &&
        a.doctor === draft.doctor &&
        a.date === draft.date &&
        Math.abs(toMinutes(a.time) - toMinutes(draft.time)) < SLOT_MINUTES,
    )
    if (clash) errors.time = `${draft.doctor} already has a patient at ${clash.time}. Choose another time.`
  }
  return errors
}

export function countByDay(list: Appointment[], from: string) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(from, i)
    const onDay = list.filter((a) => a.date === date && a.status !== 'cancelled')
    const doctors = new Map<string, number>()
    for (const a of onDay) doctors.set(a.doctor, (doctors.get(a.doctor) ?? 0) + 1)
    return { date, count: onDay.length, doctors: [...doctors].sort((a, b) => a[0].localeCompare(b[0])) }
  })
}
