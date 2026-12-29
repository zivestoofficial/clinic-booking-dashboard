import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { WithAppointments } from '../WithAppointments'
import { saveAppointment, setStatus, ValidationError } from '../lib/api'
import { formatDay, LAST_START, OPENS, toISODate, validate, type Errors } from '../lib/appointments'
import { DOCTORS, type Appointment, type Draft, type Status } from '../types'
import { STATUS_LABEL } from './Appointments'

export function AppointmentPage() {
  const { id } = useParams()
  return (
    <>
      <Link to="/appointments">Back to appointments</Link>
      <WithAppointments>
        {(all) => {
          if (!id) return <Editor all={all} />
          const found = all.find((a) => a.id === id)
          if (!found) {
            return (
              <div className="message">
                <h1>Appointment not found</h1>
                <p>It may have been removed when the sample data was reset.</p>
              </div>
            )
          }
          return found.status === 'booked' ? <Editor all={all} own={found} /> : <Closed appointment={found} />
        }}
      </WithAppointments>
    </>
  )
}

function Closed({ appointment: a }: { appointment: Appointment }) {
  return (
    <>
      <h1>{a.patient}</h1>
      <p>
        {formatDay(a.date)}, {a.time} with {a.doctor}. {a.reason}.
      </p>
      <p>
        <span className={`status ${a.status}`}>{STATUS_LABEL[a.status]}</span> This appointment is closed and can no
        longer be changed.
      </p>
    </>
  )
}

const FIELDS: (keyof Draft)[] = ['patient', 'phone', 'doctor', 'date', 'time', 'reason']

function Editor({ all, own }: { all: Appointment[]; own?: Appointment }) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const form = useRef<HTMLFormElement>(null)
  const today = toISODate(new Date())
  const [draft, setDraft] = useState<Draft>({
    patient: own?.patient ?? '',
    phone: own?.phone ?? '',
    doctor: own?.doctor ?? '',
    date: own?.date ?? today,
    time: own?.time ?? '',
    reason: own?.reason ?? '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [confirming, setConfirming] = useState(false)

  const showErrors = (next: Errors) => {
    setErrors(next)
    const first = FIELDS.find((name) => next[name])
    if (first) (form.current?.elements.namedItem(first) as HTMLElement | null)?.focus()
  }

  const finish = async () => {
    await client.invalidateQueries({ queryKey: ['appointments'] })
    navigate('/appointments')
  }
  const save = useMutation({
    mutationFn: () => saveAppointment(draft, own?.id),
    onSuccess: finish,
    onError: (error) => {
      if (error instanceof ValidationError) showErrors(error.errors)
    },
  })
  const close = useMutation({
    mutationFn: (status: Status) => setStatus(own!.id, status),
    onSuccess: finish,
  })
  const busy = save.isPending || close.isPending
  const failed = close.isError || (save.isError && !(save.error instanceof ValidationError))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next = validate(draft, all, today, own?.id)
    showErrors(next)
    if (!Object.keys(next).length) save.mutate()
  }

  const props = (name: keyof Draft) => ({
    id: name,
    name,
    value: draft[name],
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target
      setDraft((previous) => ({ ...previous, [name]: value }))
      setErrors((previous) => ({ ...previous, [name]: undefined }))
    },
  })
  const field = (name: keyof Draft, label: string, input: ReactNode, hint?: string) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {input}
      {errors[name] ? (
        <p className="error" id={`${name}-error`}>
          {errors[name]}
        </p>
      ) : (
        hint && <p className="hint">{hint}</p>
      )}
    </div>
  )

  return (
    <>
      <h1>{own ? 'Edit appointment' : 'New appointment'}</h1>
      <form ref={form} noValidate onSubmit={submit}>
        {field('patient', 'Patient name', <input autoComplete="off" {...props('patient')} />)}
        {field('phone', 'Phone', <input type="tel" autoComplete="off" {...props('phone')} />)}
        {field(
          'doctor',
          'Doctor',
          <select {...props('doctor')}>
            <option value="">Choose a doctor</option>
            {DOCTORS.map((doctor) => (
              <option key={doctor}>{doctor}</option>
            ))}
          </select>,
        )}
        <div className="pair">
          {field('date', 'Date', <input type="date" min={today} {...props('date')} />)}
          {field('time', 'Time', <input type="time" {...props('time')} />, `First ${OPENS}, last ${LAST_START}.`)}
        </div>
        {field('reason', 'Reason', <input autoComplete="off" {...props('reason')} />)}

        {failed && (
          <p className="error" role="alert">
            The change was not saved. Your details are still here, so you can try again.
          </p>
        )}
        <button className="primary" disabled={busy}>
          {own ? 'Save changes' : 'Book appointment'}
        </button>
      </form>

      {own && (
        <section className="close">
          <h2>Close this appointment</h2>
          {confirming ? (
            <>
              <p>Cancel {own.patient}'s appointment? This cannot be undone.</p>
              <button className="danger" autoFocus disabled={busy} onClick={() => close.mutate('cancelled')}>
                Yes, cancel it
              </button>
              <button disabled={busy} onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </>
          ) : (
            <>
              <button disabled={busy} onClick={() => close.mutate('done')}>
                Mark as done
              </button>
              <button disabled={busy} onClick={() => setConfirming(true)}>
                Cancel appointment
              </button>
            </>
          )}
        </section>
      )}
    </>
  )
}
