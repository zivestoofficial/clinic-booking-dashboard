import type { Appointment } from '../types'

const COLUMNS = ['date', 'time', 'patient', 'phone', 'doctor', 'reason', 'status'] as const
const HEADINGS = ['Date', 'Time', 'Patient', 'Phone', 'Doctor', 'Reason', 'Status']

function toCell(text: string): string {
  // Excel and Google Sheets can run text that starts like this as a formula. The ' keeps it as text.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function toCsv(list: Appointment[]): string {
  const rows = list.map((a) => COLUMNS.map((column) => toCell(a[column])))
  return [HEADINGS, ...rows].map((row) => row.join(',')).join('\r\n')
}

export function downloadCsv(fileName: string, csv: string) {
  // The first character tells Excel the file is UTF-8, so names in any language look right.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
