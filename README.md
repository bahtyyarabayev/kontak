# KonTak — Reservation Calendar for Small Accommodation Businesses

KonTak is a reservation and room-management platform built for small hotels, guesthouses (pansiyon), bungalows and vacation rentals in Türkiye. It is live in production with paying customers, available as an Android app and a web panel that share the same real-time data.

**Live website:** https://kontak-rezervasyon.web.app/

## Features

- **Horizontal room calendar**: rooms on rows, days on columns, color-coded reservation states
- **Reservations and guests**: create, edit and track bookings, deposits (kapora) and guest records
- **Guest registration form**: printable / PDF guest registration documents
- **Airbnb calendar sync** via iCal, handled server-side by Cloud Functions
- **WhatsApp booking messages**: one-tap reservation confirmations via `wa.me`
- **Financial report**: income summaries per period, printable
- **Credit-based pricing**: reservation packages managed from an admin panel
- **Admin panel** (`/admin`): users, packages, pricing, contact messages, soft-deleted records
- **Free tools**: occupancy, deposit, seasonal pricing and tax calculators (`/araclar`), plus a guide blog (`/rehber`)
- **Account deletion** flows on mobile and web (Play Store compliant)

## Tech stack

| Layer | Technology |
|---|---|
| Android app | Kotlin, Jetpack Compose, Room, WorkManager |
| Web app | React, TypeScript, Vite, Tailwind CSS, SSR prerendering |
| Backend | Firebase Auth, Cloud Firestore, Cloud Storage, Cloud Functions (TypeScript) |
| Hosting | Firebase Hosting |

## Repository layout

```
app/           Android application (Kotlin / Compose)
kontak-web/    Web application (React + Vite)
functions/     Firebase Cloud Functions (Airbnb iCal sync, etc.)
firestore.rules, storage.rules   Security rules
firebase.json  Hosting / rewrites configuration
```

## Running locally

### Web
```bash
cd kontak-web
npm install
npm run dev
```

### Android
1. Open the project root in Android Studio.
2. Copy `.env.example` to `.env` and fill in your own values (release signing values are only needed for release builds).
3. Run the `app` configuration on an emulator or device.

### Cloud Functions
```bash
cd functions
npm install
npm run build
firebase deploy --only functions
```

> Secrets (signing keystore, `.env`) are intentionally not committed.

## License

MIT, see [LICENSE](LICENSE).
