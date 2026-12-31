import { Link, useSearchParams } from 'react-router'
import { WithAppointments } from '../WithAppointments'
import { filterAppointments, formatDay, paginate } from '../lib/appointments'
import { downloadCsv, toCsv } from '../lib/csv'
import { DOCTORS, STATUSES, type Status } from '../types'

const PAGE_SIZE = 10
export const STATUS_LABEL: Record<Status, string> = { booked: 'Booked', done: 'Done', cancelled: 'Cancelled' }

export function Appointments() {
  // Filters live in the address, so a filtered list can be bookmarked or shared.
  const [params, setParams] = useSearchParams()
  const filters = {
    search: params.get('search') ?? '',
    doctor: params.get('doctor') ?? '',
    status: params.get('status') ?? '',
  }

  const change = (name: string, value: string) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value) next.set(name, value)
        else next.delete(name)
        if (name !== 'page') next.delete('page')
        return next
      },
      { replace: true },
    )

  return (
    <>
      <div className="title">
        <h1>Appointments</h1>
        <Link className="primary" to="/appointments/new">
          New appointment
        </Link>
      </div>
      <WithAppointments>
        {(all) => {
          const found = filterAppointments(all, filters)
          const { rows, page, pages } = paginate(found, Number(params.get('page')) || 1, PAGE_SIZE)
          if (!all.length) {
            return (
              <div className="message">
                <p>No appointments yet.</p>
                <Link to="/appointments/new">Book the first one</Link>
              </div>
            )
          }
          return (
            <>
              <search className="filters">
                <label>
                  Search
                  <input
                    type="search"
                    placeholder="Name or phone"
                    value={filters.search}
                    onChange={(event) => change('search', event.target.value)}
                  />
                </label>
                <label>
                  Doctor
                  <select value={filters.doctor} onChange={(event) => change('doctor', event.target.value)}>
                    <option value="">All doctors</option>
                    {DOCTORS.map((doctor) => (
                      <option key={doctor}>{doctor}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Status
                  <select value={filters.status} onChange={(event) => change('status', event.target.value)}>
                    <option value="">Any status</option>
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABEL[status]}
                      </option>
                    ))}
                  </select>
                </label>
                <p role="status">{found.length} found</p>
                <button
                  type="button"
                  disabled={!found.length}
                  onClick={() => downloadCsv('appointments.csv', toCsv(found))}
                >
                  Export to CSV
                </button>
              </search>

              {rows.length ? (
                <table className="list">
                  <thead>
                    <tr>
                      <th scope="col">When</th>
                      <th scope="col">Patient</th>
                      <th scope="col">Doctor</th>
                      <th scope="col">Reason</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((a) => (
                      <tr key={a.id}>
                        <td className="when">
                          {formatDay(a.date)}, {a.time}
                        </td>
                        <td className="who">
                          <Link to={`/appointments/${a.id}`}>{a.patient}</Link>
                          <span>{a.phone}</span>
                        </td>
                        <td>{a.doctor}</td>
                        <td>{a.reason}</td>
                        <td>
                          <span className={`status ${a.status}`}>{STATUS_LABEL[a.status]}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="message">
                  <p>No appointments match.</p>
                  <button onClick={() => setParams({}, { replace: true })}>Clear filters</button>
                </div>
              )}

              {pages > 1 && (
                <nav className="pages" aria-label="Pages">
                  <button disabled={page === 1} onClick={() => change('page', String(page - 1))}>
                    Previous page
                  </button>
                  <span>
                    Page {page} of {pages}
                  </span>
                  <button disabled={page === pages} onClick={() => change('page', String(page + 1))}>
                    Next page
                  </button>
                </nav>
              )}
            </>
          )
        }}
      </WithAppointments>
    </>
  )
}
