import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { listAppointments } from './lib/api'
import type { Appointment } from './types'

/** Loads the appointments and handles the waiting and failed states for every page. */
export function WithAppointments({ children }: { children: (list: Appointment[]) => ReactNode }) {
  const { data, isError, refetch } = useQuery({ queryKey: ['appointments'], queryFn: listAppointments })
  if (data) return children(data)
  if (isError) {
    return (
      <div className="message" role="alert">
        <p>The appointments could not load.</p>
        <button onClick={() => void refetch()}>Try again</button>
      </div>
    )
  }
  return (
    <p className="message" role="status">
      Loading appointments…
    </p>
  )
}
