# ReSource Frontend

User, recycler, moderator, and admin web application for the ReSource waste recycling marketplace.

Built with **React 19 + Vite 7 + Sass**, with PWA support and English/Nepali localisation.

---

## Overview

This application serves four roles:

| Role | Main experience |
|------|-----------------|
| **User** | Create and manage waste listings, track deliveries, view impact |
| **Recycler** | Browse marketplace, request pickups, manage organisation profile, view impact |
| **Moderator** | Moderate listings, suspend users, verify recyclers, manage drivers |
| **Admin** | Moderator capabilities plus moderator and category management |

---

## Features

- Waste listing marketplace with search, category, price, and status filters
- Listing creation with up to five images
- Weight-based delivery-price preview
- Recycler onboarding with document upload
- Recycler dashboard and purchased listings
- Delivery tracking
- Impact summary, category charts, and leaderboards
- Moderator and admin dashboards
- Role-based route guards
- PWA support (installable, offline fallback)
- English and Nepali translations
- Firebase push notifications

---

## Routes

### Public

| Path | Page |
|------|------|
| `/` | Landing |
| `/login` | Login |
| `/signup` | Signup |
| `/signup/role` | Role selection |
| `/forgot-password` | Forgot password |
| `/reset-password` | Reset password |
| `/profile/:id` | Public profile |
| `/listing/:id` | Listing details |
| `/collector/profile/:id` | Driver public profile |
| `/delivery/:deliveryId` | Delivery tracking |
| `/leaderboard` | Impact leaderboard |
| `/dashboard` | Dashboard |
| `/search` | Search |

### User-only

| Path | Page |
|------|------|
| `/listing/create` | Create listing |
| `/listing/:id/edit` | Edit listing |

### Recycler-only

| Path | Page |
|------|------|
| `/recycler/onboarding` | Recycler onboarding |
| `/recycler/dashboard` | Recycler dashboard |

### Moderator or admin

| Path | Page |
|------|------|
| `/moderator/dashboard/` | Listings |
| `/moderator/dashboard/listings` | Listings |
| `/moderator/dashboard/users` | Users |
| `/moderator/dashboard/recyclers` | Recyclers |
| `/moderator/dashboard/collectors` | Drivers |
| `/moderator/dashboard/collectors/create` | Create driver |
| `/moderator/dashboard/unassigned` | Unassigned listings |

### Admin-only

| Path | Page |
|------|------|
| `/moderator/dashboard/moderators` | Moderators |
| `/moderator/create` | Create moderator |
| `/moderator/dashboard/categories` | Waste categories |

---

## Structure

```text
ReSource-Frontend/
├── public/
│   ├── favicons/
│   ├── firebase-messaging-sw.js
│   ├── firebase-config.example.js
│   ├── manifest.webmanifest
│   └── PWA icons
├── src/
│   ├── components/       # Shared UI
│   ├── contexts/         # Providers and route guards
│   ├── hooks/            # API, auth, push, navigation
│   ├── i18n/             # en.json, np.json
│   ├── pages/            # Route pages
│   │   └── moderatorPages/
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
| `npm run dev` | Vite dev server on port 5173 |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | ESLint |

---

## Authentication and State

- Axios instance in `src/hooks/api.js` with `withCredentials: true`
- `useMe` loads the current user
- `UserOnly`, `RecyclerOnly`, `ModeratorOrAdminOnly`, and `AdminOnly` guard routes
- Loading, document title, toast, and confirm providers handle UI state
- No Redux or Zustand

---

## Internationalisation

- `src/i18n/config.js` initialises i18next
- Translations live in `src/i18n/locales/en.json` and `np.json`
- Language selection is persisted by `i18next-browser-languagedetector`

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
