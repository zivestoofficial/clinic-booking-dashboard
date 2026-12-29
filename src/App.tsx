import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { HashRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router'
import { setDemoMode, type DemoMode } from './lib/api'
import { AppointmentPage } from './pages/AppointmentPage'
import { Appointments } from './pages/Appointments'
import { Overview } from './pages/Overview'

const USER = 'clinic-demo-user'

export function App() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return (
    <QueryClientProvider client={client}>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Layout />}>
            <Route index element={<Overview />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="appointments/new" element={<AppointmentPage key="new" />} />
            <Route path="appointments/:id" element={<AppointmentPage key="edit" />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </QueryClientProvider>
  )
}

function Login() {
  const navigate = useNavigate()
  const from = useLocation().state?.from ?? '/'
  return (
    <main className="login">
      <h1>Harbour Clinic</h1>
      <p>A sample booking desk. The clinic, the patients and the numbers are all made up.</p>
      <button
        className="primary"
        onClick={() => {
          sessionStorage.setItem(USER, 'yes')
          navigate(from, { replace: true })
        }}
      >
        Open the demo
      </button>
      <p className="note">No password needed. Changes stay in this browser and reset the next day.</p>
    </main>
  )
}

function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  if (!sessionStorage.getItem(USER)) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return (
    <div className="shell">
      <header>
        <Link to="/" className="brand">
          Harbour Clinic
        </Link>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Overview
          </NavLink>
          <NavLink to="/appointments">Appointments</NavLink>
        </nav>
        <div className="demo">
          <DemoSwitch />
          <button
            className="plain"
            onClick={() => {
              sessionStorage.removeItem(USER)
              navigate('/login')
            }}
          >
            Leave demo
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}

function DemoSwitch() {
  const client = useQueryClient()
  return (
    <label>
      Demo data
      <select
        defaultValue="normal"
        onChange={(event) => {
          setDemoMode(event.target.value as DemoMode)
          void client.resetQueries()
        }}
      >
        <option value="normal">Normal</option>
        <option value="empty">Empty</option>
        <option value="error">Server error</option>
      </select>
    </label>
  )
}

function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go to the overview</Link>
      </p>
    </>
  )
}
