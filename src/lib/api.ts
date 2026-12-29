import { DOCTORS, type Appointment, type Draft, type Status } from '../types'
import { addDays, toISODate, validate, type Errors } from './appointments'

/**
 * A stand-in for a real server. It keeps the data in this browser, waits a moment
 * like a network would, and can be told to fail so the error screens can be seen.
 * To use a real server, replace the functions below with fetch calls.
 */
const KEY = 'clinic-demo'
const PATIENTS = [
  'Nora Diaz', 'Omar Said', 'Ella Novak', 'Ravi Menon', 'Grace Obi', 'Liam Walsh', 'Priya Nair', 'Hugo Silva',
  'Amara Cole', 'Ben Carter', 'Yuki Tanaka', 'Sofia Rossi', 'Noah Berg', 'Zara Malik', 'Ivan Petrov', 'Chloe Martin',
]
const REASONS = ['Checkup', 'Follow-up', 'Blood test', 'Vaccination', 'Back pain', 'Skin rash']
const TIMES = ['09:00', '10:00', '11:30', '13:00', '14:30', '16:00', '12:15']
const PER_DAY = [4, 6, 5, 7, 3, 5, 2, 4]

export type DemoMode = 'normal' | 'empty' | 'error'
let mode: DemoMode = 'normal'
export const setDemoMode = (next: DemoMode) => {
  mode = next
}

export class ValidationError extends Error {
  constructor(public errors: Errors) {
    super('Some details need fixing.')
  }
}

export function seed(today: string): Appointment[] {
  const list: Appointment[] = []
  PER_DAY.forEach((count, day) => {
    for (let i = 0; i < count; i++) {
      const n = list.length
      list.push({
        id: `seed-${n}`,
        patient: PATIENTS[(n * 5) % PATIENTS.length],
        phone: `555 01${String((n * 7) % 100).padStart(2, '0')}`,
        doctor: DOCTORS[i % DOCTORS.length],
        date: addDays(today, day - 1),
        time: TIMES[i % TIMES.length],
        reason: REASONS[(n * 5) % REASONS.length],
        status: day === 0 ? 'done' : n % 9 === 5 ? 'cancelled' : 'booked',
      })
    }
  })
  return list
}

function read(): Appointment[] {
  const today = toISODate(new Date())
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    // Sample data is dated around today, so start again on a new day.
    if (saved?.day === today) return saved.list
  } catch {
    // Unreadable saved data: fall through and start again.
  }
  const list = seed(today)
  write(list)
  return list
}

function write(list: Appointment[]) {
  localStorage.setItem(KEY, JSON.stringify({ day: toISODate(new Date()), list }))
}

async function network() {
  await new Promise((resolve) => setTimeout(resolve, import.meta.env.MODE === 'test' ? 0 : 350))
  if (mode === 'error') throw new Error('The server did not answer.')
}

export async function listAppointments(): Promise<Appointment[]> {
  await network()
  return mode === 'empty' ? [] : read()
}

export async function saveAppointment(draft: Draft, id?: string): Promise<void> {
  await network()
  const list = read()
  const errors = validate(draft, list, toISODate(new Date()), id)
  if (Object.keys(errors).length) throw new ValidationError(errors)
  const clean = { ...draft, patient: draft.patient.trim(), phone: draft.phone.trim(), reason: draft.reason.trim() }
  if (!id) return write([...list, { ...clean, id: crypto.randomUUID(), status: 'booked' }])
  if (!list.some((a) => a.id === id)) throw new Error('This appointment no longer exists.')
  write(list.map((a) => (a.id === id ? { ...a, ...clean } : a)))
}

export async function setStatus(id: string, status: Status): Promise<void> {
  await network()
  write(read().map((a) => (a.id === id ? { ...a, status } : a)))
}
