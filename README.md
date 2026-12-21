# TDB Booking Frontend

Darshan slot booking frontend for Travancore Devaswom Board temples.

## Features

- Pick a temple and a date (next 7 days, IST) and see darshan slots with start time and remaining tickets
- Full and already-started slots are shown but cannot be booked
- Booking form with validation (name, 10-digit Indian mobile, tickets between 1 and remaining)
- Shareable links: temple and date live in the URL (`/?temple=sabarimala&date=2026-12-26`), survive refresh and work with browser Back
- Unknown temples and dates outside the 7-day window in a link are ignored
- Switching selection cancels the previous slot request; a late response never replaces the current slots
- Loading, empty and error states with retry
- Safe submit: Book is disabled while a booking is in flight and a second tap in the same tick is ignored, so a double tap creates one booking
- A failed booking keeps what the devotee typed and shows an error; Book retries with the same idempotency key
- Idempotent bookings: each attempt sends a client-generated `nanoid` key; the server returns the original booking for a repeated key without taking tickets again
- My bookings page (`/bookings`): enter a mobile number to see bookings with temple, date, start time (IST), tickets and status
- Cancel after an inline confirmation; the booking shows as cancelled at once and rolls back with an error if the API fails
- Bookings whose slot has started have no cancel action and explain why
- All dates and times are shown in IST (Asia/Kolkata) whatever the device time zone
- English and Malayalam (മലയാളം) with a switch in the header; the choice is saved in localStorage and `<html lang>` follows it; dates and times follow the language and stay in IST
- Accessible: every field has a label, slots and all actions work by keyboard with visible focus rings, booking and cancel results are announced through live regions and focus moves to the booking confirmation
- In-memory mock API (`src/api/mockApi.ts`) with 200–1500 ms latency, a configurable 20% failure rate before the write (`failureRate`) and a 5% lost-response rate after the write (`responseLossRate`)

## Stack

- React 18+ with TypeScript (strict)
- Vite
- Tailwind CSS
- Vitest and React Testing Library
- TanStack Query, React Hook Form, Zod, React Router, date-fns, i18next with react-i18next and i18next-browser-languagedetector

## Run

```bash
npm install
npm run dev
```

## Test

```bash
npm test -- --run
```

## Build

```bash
npm run build
```

## Pull requests

- P1: [Slot list and booking form](https://github.com/ananthikaanu/tdb-booking-frontend/pull/6)
- P2: [Shareable filters](https://github.com/ananthikaanu/tdb-booking-frontend/pull/7)
- P3: [Safe submit](https://github.com/ananthikaanu/tdb-booking-frontend/pull/8)
- P4: [My bookings and cancellation](https://github.com/ananthikaanu/tdb-booking-frontend/pull/9)
- P5: [Accessibility and Malayalam](https://github.com/ananthikaanu/tdb-booking-frontend/pull/10)
