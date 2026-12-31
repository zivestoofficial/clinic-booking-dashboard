# Clinic booking dashboard

A sample project by Zivesto. It is not client work: the clinic, the patients and all the numbers are made up.

**Live demo:** https://zivestoofficial.github.io/clinic-booking-dashboard/

![Overview page with today's patients and a chart of the next seven days](screenshots/overview.png)

## What it does

- Shows today's patients and a chart of the next seven days
- Lists appointments with search, filters and pages
- Exports the filtered list to a CSV file for Excel or Google Sheets
- Books, edits, completes and cancels appointments
- Stops two bookings for the same doctor less than 30 minutes apart
- Works on a phone and with a keyboard

Use **Demo data** in the menu to see the empty screen and the server error screen.

<img src="screenshots/mobile.png" alt="Appointment list on a phone" width="300">

## Run it

You need Node.js 22.12 or newer.

```
npm install
npm run dev
```

`npm test` runs the tests. `npm run build` checks the types and writes the site to `docs`.

## Choices, and why

- **No real server.** `src/lib/api.ts` keeps the data in your browser and waits a moment like a network would. To use a real server, replace the functions in that one file.
- **The sign-in page is only a demo.** It has no password and protects nothing. A real clinic needs proper accounts on the server.
- **Filters live in the address.** A filtered list can be bookmarked or shared, and the page number resets when a filter changes.
- **Booking rules are plain functions.** They are in `src/lib/appointments.ts`, away from the screens, so they are easy to test. The form and the save step use the same rules.
- **Dates use the clinic's local day.** The common `toISOString()` shortcut gives the wrong day near midnight in many time zones.
- **The chart has no chart library.** Seven bars do not need one. The same numbers are available as a table.

Built with React, TypeScript, Vite, React Router, TanStack Query, Vitest and Testing Library.
