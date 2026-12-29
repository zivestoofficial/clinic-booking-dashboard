import { Link } from 'react-router'
import { WithAppointments } from '../WithAppointments'
import { countByDay, filterAppointments, formatDay, toISODate } from '../lib/appointments'
import type { Appointment } from '../types'

export function Overview() {
  const today = toISODate(new Date())
  return (
    <>
      <div className="title">
        <h1>Overview</h1>
        <Link className="primary" to="/appointments/new">
          New appointment
        </Link>
      </div>
      <WithAppointments>
        {(all) => (
          <div className="overview">
            <Today list={all} today={today} />
            <Week list={all} today={today} />
          </div>
        )}
      </WithAppointments>
    </>
  )
}

function Today({ list, today }: { list: Appointment[]; today: string }) {
  const booked = filterAppointments(list, { search: '', doctor: '', status: 'booked' }).filter((a) => a.date === today)
  return (
    <section>
      <h2>Today, {formatDay(today)}</h2>
      {booked.length ? (
        <ol className="agenda">
          {booked.map((a) => (
            <li key={a.id}>
              <time>{a.time}</time>
              <div>
                <Link to={`/appointments/${a.id}`}>{a.patient}</Link>
                <span>
                  {a.reason}, {a.doctor}
                </span>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p>No patients are booked for today.</p>
      )}
    </section>
  )
}

function Week({ list, today }: { list: Appointment[]; today: string }) {
  const days = countByDay(list, today)
  const top = Math.max(1, ...days.map((day) => day.count))
  const total = days.reduce((sum, day) => sum + day.count, 0)
  return (
    <section>
      <h2>Next 7 days</h2>
      <p>{total} appointments, not counting cancelled ones.</p>
      <div className="chart" role="group" aria-label="Bar chart of appointments per day">
        {days.map((day) => {
          const label = formatDay(day.date)
          return (
            <div
              key={day.date}
              className="day"
              tabIndex={0}
              role="img"
              aria-label={`${label}: ${day.count} appointments`}
            >
              <div className="plot">
                <span className="count">{day.count}</span>
                <div className="bar" style={{ height: `calc((100% - 24px) * ${day.count / top})` }} />
              </div>
              <span className="label">{label.split(/,? /).slice(0, 2).join(' ')}</span>
              <div className="tip">
                <strong>{day.count} appointments</strong>
                {day.doctors.map(([doctor, count]) => (
                  <span key={doctor}>
                    {count} with {doctor}
                  </span>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <details>
        <summary>Show as a table</summary>
        <table aria-label="Appointments per day">
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Appointments</th>
              <th scope="col">By doctor</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date}>
                <td>{formatDay(day.date)}</td>
                <td>{day.count}</td>
                <td>{day.doctors.map(([doctor, count]) => `${doctor}: ${count}`).join(', ') || 'None'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}
