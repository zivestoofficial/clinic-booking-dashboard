import type { Appointment } from '../types'
import { toCsv } from './csv'

const HEADINGS = 'Date,Time,Patient,Phone,Doctor,Reason,Status'

const make = (over: Partial<Appointment> = {}): Appointment => ({
  id: '1',
  patient: 'Nora Diaz',
  phone: '555 0101',
  doctor: 'Dr. Asha Rao',
  date: '2030-05-06',
  time: '10:00',
  reason: 'Checkup',
  status: 'booked',
  ...over,
})

describe('toCsv', () => {
  it('writes the headings, then one line per appointment', () => {
    expect(toCsv([])).toBe(HEADINGS)
    expect(toCsv([make(), make({ time: '11:00', status: 'done' })])).toBe(
      [
        HEADINGS,
        '2030-05-06,10:00,Nora Diaz,555 0101,Dr. Asha Rao,Checkup,booked',
        '2030-05-06,11:00,Nora Diaz,555 0101,Dr. Asha Rao,Checkup,done',
      ].join('\r\n'),
    )
  })

  it.each([
    ['a comma', { patient: 'Diaz, Nora' }, ',"Diaz, Nora",'],
    ['a quote', { patient: 'Nora "No" Diaz' }, ',"Nora ""No"" Diaz",'],
    ['a line break', { reason: 'Fever\nCough' }, ',"Fever\nCough",'],
  ])('keeps text with %s in one cell', (_, over, cell) => {
    expect(toCsv([make(over)])).toContain(cell)
  })

  it.each([
    [{ reason: '=1+1' }, ",'=1+1,"],
    [{ reason: '-2' }, ",'-2,"],
    [{ reason: '@SUM(A1)' }, ",'@SUM(A1),"],
    [{ phone: '+91 555 0101' }, ",'+91 555 0101,"],
    [{ reason: '=A1,B1' }, `,"'=A1,B1",`],
  ])('stops a spreadsheet from running %o as a formula', (over, cell) => {
    expect(toCsv([make(over)])).toContain(cell)
  })
})
