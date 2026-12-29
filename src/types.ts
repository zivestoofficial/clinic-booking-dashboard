export const DOCTORS = ['Dr. Asha Rao', 'Dr. Tom Ellis', 'Dr. Mei Lin'] as const
export const STATUSES = ['booked', 'done', 'cancelled'] as const

export type Status = (typeof STATUSES)[number]

export interface Appointment {
  id: string
  patient: string
  phone: string
  doctor: string
  /** YYYY-MM-DD, in the clinic's local time */
  date: string
  /** HH:MM, 24-hour */
  time: string
  reason: string
  status: Status
}

export type Draft = Omit<Appointment, 'id' | 'status'>

export interface Filters {
  search: string
  doctor: string
  status: string
}
