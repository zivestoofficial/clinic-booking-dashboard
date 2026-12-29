import type { Appointment, Draft } from '../types'
import { addDays, countByDay, filterAppointments, paginate, toISODate, validate } from './appointments'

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
const draft = (over: Partial<Draft> = {}): Draft => {
  const { patient, phone, doctor, date, time, reason } = make()
  return { patient, phone, doctor, date, time, reason, ...over }
}
const TODAY = '2030-05-01'

describe('dates', () => {
  it('formats the local day, not the UTC day', () => {
    expect(toISODate(new Date(2030, 0, 5, 0, 30))).toBe('2030-01-05')
    expect(toISODate(new Date(2030, 0, 5, 23, 30))).toBe('2030-01-05')
  })
  it('crosses month and leap-day boundaries', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2030-01-01', -1)).toBe('2029-12-31')
  })
})

describe('filterAppointments', () => {
  const list = [
    make({ id: 'a', date: '2030-05-07', time: '09:00' }),
    make({ id: 'b', patient: 'Omar Said', phone: '555 0199', doctor: 'Dr. Mei Lin' }),
    make({ id: 'c', time: '09:30', status: 'cancelled' }),
  ]
  const ids = (over: object) =>
    filterAppointments(list, { search: '', doctor: '', status: '', ...over }).map((a) => a.id)

  it('sorts by date, then time', () => expect(ids({})).toEqual(['c', 'b', 'a']))
  it('searches names, ignoring case and outer spaces', () => expect(ids({ search: ' oMAR ' })).toEqual(['b']))
  it('searches phone numbers, ignoring spaces', () => expect(ids({ search: '5550199' })).toEqual(['b']))
  it('combines filters', () => expect(ids({ doctor: 'Dr. Asha Rao', status: 'booked' })).toEqual(['a']))
})

describe('paginate', () => {
  it('returns the last, shorter page', () => {
    const items = Array.from({ length: 21 }, (_, i) => i)
    expect(paginate(items, 3, 10)).toEqual({ rows: [20], page: 3, pages: 3 })
  })
  it('moves back to a real page when the list gets shorter', () => {
    expect(paginate([1, 2], 5, 10).page).toBe(1)
  })
  it('has one empty page for an empty list', () => {
    expect(paginate([], 1, 10)).toEqual({ rows: [], page: 1, pages: 1 })
  })
})

describe('validate', () => {
  it('accepts a good appointment', () => expect(validate(draft(), [], TODAY)).toEqual({}))
  it('names every missing field', () => {
    const empty = { patient: ' ', phone: '', doctor: '', date: '', time: '', reason: '' }
    expect(Object.keys(validate(empty, [], TODAY)).sort()).toEqual([
      'date', 'doctor', 'patient', 'phone', 'reason', 'time',
    ])
  })
  it('rejects a phone number that is too short', () => {
    expect(validate(draft({ phone: '12' }), [], TODAY).phone).toBeTruthy()
  })
  it('rejects a past date but accepts today', () => {
    expect(validate(draft({ date: '2030-04-30' }), [], TODAY).date).toBeTruthy()
    expect(validate(draft({ date: TODAY }), [], TODAY).date).toBeUndefined()
  })
  it('rejects times outside opening hours', () => {
    expect(validate(draft({ time: '08:59' }), [], TODAY).time).toBeTruthy()
    expect(validate(draft({ time: '16:31' }), [], TODAY).time).toBeTruthy()
    expect(validate(draft({ time: '16:30' }), [], TODAY).time).toBeUndefined()
  })
  it('stops a double booking for the same doctor only', () => {
    expect(validate(draft(), [make()], TODAY).time).toMatch(/already/i)
    expect(validate(draft({ doctor: 'Dr. Mei Lin' }), [make()], TODAY)).toEqual({})
  })
  it('treats bookings less than 30 minutes apart as a clash', () => {
    expect(validate(draft({ time: '10:29' }), [make()], TODAY).time).toMatch(/already/i)
    expect(validate(draft({ time: '10:30' }), [make()], TODAY).time).toBeUndefined()
  })
  it('allows a cancelled slot, and saving an appointment over itself', () => {
    expect(validate(draft(), [make({ status: 'cancelled' })], TODAY)).toEqual({})
    expect(validate(draft(), [make()], TODAY, '1')).toEqual({})
  })
})

describe('countByDay', () => {
  it('covers seven days, keeps empty days and skips cancelled ones', () => {
    const list = [make({ date: '2030-05-02' }), make({ date: '2030-05-02', status: 'cancelled' })]
    const days = countByDay(list, TODAY)
    expect(days.map((d) => d.count)).toEqual([0, 1, 0, 0, 0, 0, 0])
    expect(days[6].date).toBe('2030-05-07')
  })
})
