import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { App } from './App'
import { listAppointments, seed, setDemoMode } from './lib/api'
import { addDays, toISODate, validate } from './lib/appointments'

const today = toISODate(new Date())

const open = (path: string, signedIn = true) => {
  if (signedIn) sessionStorage.setItem('clinic-demo-user', 'yes')
  window.location.hash = path
  render(<App />)
  return userEvent.setup()
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  setDemoMode('normal')
})

it('has sample data that follows its own booking rules', () => {
  const list = seed(today)
  const broken = list.filter((a) => a.status !== 'cancelled' && Object.keys(validate(a, list, addDays(today, -1), a.id)).length)
  expect(broken).toEqual([])
})

it('asks for sign-in first, then opens the page that was asked for', async () => {
  const user = open('#/appointments', false)
  await user.click(await screen.findByRole('button', { name: 'Open the demo' }))
  expect(await screen.findByRole('heading', { name: 'Appointments' })).toBeInTheDocument()
})

it('shows loading, then ten rows, then the next page', async () => {
  const user = open('#/appointments')
  expect(await screen.findByText('Loading appointments…')).toBeInTheDocument()
  expect(within(await screen.findByRole('table')).getAllByRole('row')).toHaveLength(11)
  await user.click(screen.getByRole('button', { name: 'Next page' }))
  expect(screen.getByText('Page 2 of 4')).toBeInTheDocument()
})

it('says when a search finds nothing and offers a way back', async () => {
  const user = open('#/appointments')
  await user.type(await screen.findByLabelText('Search'), 'zzz')
  expect(await screen.findByText('No appointments match.')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Clear filters' }))
  expect(await screen.findByRole('table')).toBeInTheDocument()
})

it('shows an error and recovers when tried again', async () => {
  setDemoMode('error')
  const user = open('#/appointments')
  expect(await screen.findByRole('alert')).toHaveTextContent('could not load')
  setDemoMode('normal')
  await user.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('table')).toBeInTheDocument()
})

it('explains a bad form and moves to the first problem', async () => {
  const user = open('#/appointments/new')
  await user.click(await screen.findByRole('button', { name: 'Book appointment' }))
  expect(await screen.findByText("Enter the patient's name.")).toBeInTheDocument()
  expect(screen.getByLabelText('Patient name')).toHaveFocus()
  expect(screen.getByLabelText('Patient name')).toBeInvalid()
})

it('books an appointment and shows it in the list', async () => {
  const user = open('#/appointments/new')
  await user.type(await screen.findByLabelText('Patient name'), 'Tara Quinn')
  await user.type(screen.getByLabelText('Phone'), '555 0177')
  await user.selectOptions(screen.getByLabelText('Doctor'), 'Dr. Mei Lin')
  await user.clear(screen.getByLabelText('Date'))
  await user.type(screen.getByLabelText('Date'), addDays(today, 20))
  await user.type(screen.getByLabelText('Time'), '09:30')
  await user.type(screen.getByLabelText('Reason'), 'Checkup')
  await user.click(screen.getByRole('button', { name: 'Book appointment' }))
  await user.type(await screen.findByLabelText('Search'), 'Tara')
  expect(await screen.findByRole('link', { name: 'Tara Quinn' })).toBeInTheDocument()
})

it('edits an appointment', async () => {
  const user = open('#/appointments/seed-12')
  const reason = await screen.findByLabelText('Reason')
  await user.clear(reason)
  await user.type(reason, 'Second opinion')
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByRole('heading', { name: 'Appointments' })
  expect((await listAppointments()).find((a) => a.id === 'seed-12')?.reason).toBe('Second opinion')
})

it('cancels only after a second click', async () => {
  const user = open('#/appointments/seed-6')
  await user.click(await screen.findByRole('button', { name: 'Cancel appointment' }))
  expect((await listAppointments()).find((a) => a.id === 'seed-6')?.status).toBe('booked')
  await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }))
  await waitFor(async () => {
    expect((await listAppointments()).find((a) => a.id === 'seed-6')?.status).toBe('cancelled')
  })
})

it('shows the week as a chart and as a table', async () => {
  open('#/')
  const table = await screen.findByRole('table', { name: 'Appointments per day' })
  expect(within(table).getAllByRole('row')).toHaveLength(8)
})

it('exports every matching appointment, not only the page on screen', async () => {
  let file: Blob | undefined
  // jsdom has no object URLs and cannot download, so both are replaced here.
  URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
    file = blob as Blob
    return 'blob:test'
  })
  URL.revokeObjectURL = vi.fn()
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

  const user = open('#/appointments')
  await user.selectOptions(await screen.findByLabelText('Status'), 'Booked')
  const found = parseInt(screen.getByText(/^\d+ found$/).textContent!)
  expect(found).toBeGreaterThan(10)
  await user.click(screen.getByRole('button', { name: 'Export to CSV' }))
  expect(click).toHaveBeenCalledOnce()
  click.mockRestore()

  const text = await new Promise<string>((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.readAsText(file!)
  })
  const lines = text.split('\r\n').slice(1)
  expect(lines).toHaveLength(found)
  expect(lines.every((line) => line.endsWith(',booked'))).toBe(true)
})

it('turns export off when nothing matches', async () => {
  const user = open('#/appointments')
  await user.type(await screen.findByLabelText('Search'), 'zzz')
  expect(screen.getByRole('button', { name: 'Export to CSV' })).toBeDisabled()
})
