# ReSource Collector Frontend

Mobile-first web application for drivers and delivery collectors in the ReSource waste recycling marketplace.

Built with **React 19 + Vite 7 + Sass**, with PWA support and English/Nepali localisation.

---

## Overview

The collector app is the driver-facing side of ReSource. Drivers use it to:

- Log in with their phone number and password
- Receive real-time pickup offers
- Accept or reject offers before the 30-second timeout
- Move a delivery through `heading_to_pickup`, `picked_up`, and `delivered`
- View active and completed deliveries
- Track weekly earnings and lifetime impact
- Manage their profile and password

---

## Features

- Socket.IO connection to the driver's private room
- Real-time `pickup_offer` and `pickup_offer_expired` events
- Active delivery dashboard
- Delivery status updates
- Delivery history
- Weekly earnings breakdown
- Lifetime impact statistics
- Driver profile and photo upload
- SMS-based password reset
- PWA support (installable, offline fallback)
- English and Nepali translations
- Firebase push notifications

---

## Routes

| Path | Page |
|------|------|
| `/` | Landing |
| `/login` | Driver login |
| `/signup` | Driver signup |
| `/forgot-password` | Forgot password |
| `/reset-password` | Reset password |
| `/dashboard` | Active deliveries and offers |
| `/history` | Completed deliveries |
| `/earnings` | Weekly earnings |
| `/profile/:id` | Driver profile |
| `/profile/edit` | Edit profile |
| `/delivery/:deliveryId` | Delivery status |

---

## Structure

```text
ReSource-Collector-Frontend/
├── public/
│   ├── favicons/
│   ├── firebase-messaging-sw.js
│   ├── firebase-config.example.js
│   ├── manifest.webmanifest
│   └── PWA icons
├── src/
│   ├── components/       # Shared UI
│   ├── contexts/         # Providers
│   ├── hooks/            # API, driver auth, push, navigation
│   ├── i18n/             # en.json, np.json
│   ├── pages/            # Route pages
│   ├── styles/           # Sass partials
│   └── utils/            # Formatting, pricing, translations
├── firebase.js           # Firebase web initialisation
├── vite.config.js        # Vite + PWA configuration
└── .env.example
```

---

## Environment

Copy `.env.example` to `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_BACKEND_URI=http://localhost:5000
VITE_USER_FRONTEND_URL=http://localhost:5173

VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_VAPID_KEY=
```

For background push notifications, also create `public/firebase-config.js`:

```bash
cp public/firebase-config.example.js public/firebase-config.js
```

Fill in the same Firebase web configuration. This file is gitignored.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server on port 5174 |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | ESLint |

---

## Real-Time Dispatch

The collector app connects to the backend with Socket.IO:

```js
const socket = io(import.meta.env.VITE_BACKEND_URI, {
  withCredentials: true,
});

socket.emit("joinDriverRoom", driver.driver_id);

socket.on("pickup_offer", (offer) => {
  // Show the offer UI with a 30-second countdown
});

socket.on("pickup_offer_expired", () => {
  // Hide the offer UI
});
```

Accepting an offer calls:

```text
POST /api/pickup/accept/:pickupId
```

Rejecting calls:

```text
POST /api/pickup/reject/:pickupId
```

See [ARCHITECTURE.md](../ARCHITECTURE.md#6-pickup-dispatch) for the full dispatch algorithm.

---

## Authentication

- Driver JWT is stored in the `driver_token` HttpOnly cookie
- `useDriver` loads the current driver
- Requests use `withCredentials: true`
- Forgot-password uses the driver's registered phone number and Twilio SMS

---

## Internationalisation

- `src/i18n/config.js` initialises i18next
- Translations live in `src/i18n/locales/en.json` and `np.json`

When adding UI text, add keys to both locale files.

---

## PWA

`vite-plugin-pwa` generates the service worker during build.

- `manifest.webmanifest` defines the install experience
- `firebase-messaging-sw.js` handles background push notifications
- HTTPS is required in production

---

## Build and Deploy

```bash
npm run build
```

Deploy the `dist/` folder to Vercel, Netlify, or any static host. Configure an SPA rewrite to `index.html`.

See [DEPLOYMENT.md](../DEPLOYMENT.md).

---

## Related Documents

- [README.md](../README.md)
- [SETUP.md](../SETUP.md)
- [API_REFERENCE.md](../API_REFERENCE.md)
- [ARCHITECTURE.md](../ARCHITECTURE.md)
- [docs/FLOWS.md](../docs/FLOWS.md)
