# ReSource

> A full-stack waste recycling marketplace that connects households, recyclers, and delivery collectors — built as a Final Year Project.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14%2B-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

---

## Table of Contents

- [Overview](#overview)
- [The Problem](#the-problem)
- [Key Features](#key-features)
- [Roles](#roles)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Database](#database)
- [Running the Applications](#running-the-applications)
- [API and Real-Time Events](#api-and-real-time-events)
- [How Pickup Dispatch Works](#how-pickup-dispatch-works)
- [Impact Tracking](#impact-tracking)
- [Available Scripts](#available-scripts)
- [Deployment](#deployment)
- [Security](#security)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Documentation](#documentation)
- [Contributors](#contributors)
- [License](#license)

---

## Overview

**ReSource** is a multi-platform waste recycling marketplace. Households and businesses list recyclable waste, verified recyclers browse and book pickups, and delivery collectors (drivers) collect the waste and deliver it to the recycler. Every completed delivery produces an environmental impact record with a carbon-offset estimate, which feeds user and recycler leaderboards.

The system is split into three deployable applications:

| Application | Audience | Purpose |
|-------------|----------|---------|
| **ReSource-Backend** | All clients | REST API, authentication, business logic, Socket.IO dispatch, database access |
| **ReSource-Frontend** | Users, recyclers, moderators, admins | Marketplace, listings, profiles, impact dashboards, admin console |
| **ReSource-Collector-Frontend** | Drivers / collectors | Real-time pickup offers, active deliveries, earnings, history |

The project was developed as a Final Year Project and is published here as a portfolio/reference implementation.

---

## The Problem

Recycling in many cities is informal and fragmented:

- Households do not know who will accept a given type of waste.
- Recyclers lack a reliable supply of sorted, listed material.
- Collection is coordinated through phone calls and messaging apps.
- There is no simple way to measure the environmental impact of recycling.

ReSource turns this into a structured marketplace with transparent listings, verified recyclers, geo-aware driver dispatch, delivery tracking, and measurable impact.

---

## Key Features

### Marketplace

- Role-based registration for users, recyclers, drivers, moderators, and admins
- Waste listings with title, description, category, quantity, unit, price, pickup location, and up to five images
- Search, category filters, price range, sorting, and pagination
- Listing lifecycle: `active` → `pending` → `completed`
- Smart delivery-pricing suggestions based on weight
- English and Nepali localisation

### Pickup and Delivery

- Recyclers request pickup for an active listing
- Geo-aware driver queue built from distance bands and vehicle capacity
- Sequential driver offers over Socket.IO with a 30-second timeout per driver
- Automatic fallback to the next driver on reject or timeout
- Manual driver assignment for moderators when automatic dispatch fails
- Three-step delivery flow: `heading_to_pickup` → `picked_up` → `delivered`
- Driver earnings and weekly breakdown

### Impact and Engagement

- Carbon-offset estimation per completed transaction
- Category-wise impact breakdown
- Monthly and yearly leaderboards for users and recyclers
- Personal impact summary and rank
- Impact statistics for drivers

### Administration

- Moderator and admin dashboards
- User suspension and reinstatement
- Recycler verification and document review
- Driver creation, deactivation, and reactivation
- Listing moderation and deletion
- Waste category management
- Unassigned-listing queue and manual dispatch

### Platform

- Progressive Web App (PWA) support for both frontends
- Firebase Cloud Messaging push notifications
- Email verification and password reset via Resend
- SMS password reset for drivers via Twilio
- Image and document uploads via Cloudinary
- HttpOnly cookie authentication with separate user and driver tokens

---

## Roles

| Role | App | Capabilities |
|------|-----|--------------|
| **User** | User frontend | Create and manage waste listings, request recycler pickup indirectly through listings, track deliveries, view impact |
| **Recycler** | User frontend | Browse marketplace, request pickups, manage recycler profile and documents, view impact and leaderboard |
| **Driver / Collector** | Collector frontend | Receive pickup offers, accept/reject, update delivery status, view earnings and history |
| **Moderator** | User frontend | Moderate listings, suspend users, verify recyclers, manage drivers, resolve unassigned pickups |
| **Admin** | User frontend | Everything a moderator can do, plus create moderators and manage waste categories |

Authentication is split into two cookie families:

- `user_token` — users, recyclers, moderators, and admins
- `driver_token` — drivers

---

## Architecture

```text
┌─────────────────────────────┐      ┌──────────────────────────────┐
│  ReSource-Frontend          │      │  ReSource-Collector-Frontend │
│  Users / Recyclers /        │      │  Drivers / Collectors        │
│  Moderators / Admins        │      │                              │
│  React + Vite + PWA         │      │  React + Vite + PWA          │
└──────────────┬──────────────┘      └──────────────┬───────────────┘
               │                                    │
               │        HTTPS REST + WebSocket      │
               └────────────────┬───────────────────┘
                                ▼
                 ┌──────────────────────────────┐
                 │  ReSource-Backend            │
                 │  Express 5 + Socket.IO 4     │
                 │  Prisma 6 + JWT + bcrypt     │
                 └──────────────┬───────────────┘
                                │
        ┌───────────────┬───────┴────────┬────────────────┐
        ▼               ▼                ▼                ▼
  PostgreSQL      Cloudinary        Firebase          Resend / Twilio
  (Prisma)        (uploads)         (push)            (email / SMS)
```

For a deeper explanation, see [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **User frontend** | React 19, React Router 7, Vite 7, Sass, i18next, Recharts |
| **Collector frontend** | React 19, React Router 7, Vite 7, Sass, i18next |
| **Backend** | Node.js (ESM), Express 5, Socket.IO 4 |
| **Database** | PostgreSQL 14+, Prisma ORM 6 |
| **Authentication** | JWT in HttpOnly cookies, bcrypt password hashing |
| **Validation** | express-validator |
| **File uploads** | Multer (memory storage) → Cloudinary |
| **Email** | Resend |
| **SMS** | Twilio |
| **Push notifications** | Firebase Cloud Messaging (Firebase Admin SDK) |
| **PWA** | vite-plugin-pwa |
| **Charts** | Recharts |

---

## Repository Structure

```text
ReSource/
├── ReSource-Backend/
│   ├── config/                  # Firebase Admin initialisation
│   ├── prisma/
│   │   ├── migrations/          # SQL migrations
│   │   ├── schema.prisma        # Data model
│   │   └── seed.js              # Optional seed data
│   ├── src/
│   │   ├── controllers/         # Request handlers
│   │   ├── middleware/          # Auth, uploads, validation
│   │   ├── routes/              # Express routers
│   │   ├── services/            # Push notification service
│   │   └── utils/               # Pricing, geo, queues, email, SMS
│   └── index.js                 # Server entry point
├── ReSource-Frontend/
│   ├── public/                  # PWA assets, service worker
│   └── src/
│       ├── components/          # Shared UI
│       ├── contexts/            # Route guards and providers
│       ├── hooks/               # API and auth hooks
│       ├── i18n/                # English / Nepali translations
│       ├── pages/               # Route pages
│       ├── styles/              # Sass partials
│       └── utils/               # Formatting and pricing helpers
├── ReSource-Collector-Frontend/
│   ├── public/                  # PWA assets, service worker
│   └── src/                     # Driver-focused UI
├── docs/
│   ├── DATABASE.md              # Data model reference
│   └── FLOWS.md                 # End-to-end user and system flows
├── ARCHITECTURE.md
├── API_REFERENCE.md
├── CONTRIBUTING.md
├── DEPLOYMENT.md
├── SECURITY.md
├── SETUP.md
└── README.md
```

---

## Quick Start

### Prerequisites

- Node.js 18 or newer (20 LTS recommended)
- npm 9 or newer
- PostgreSQL 14 or newer
- A Firebase project (optional, for push notifications)
- Cloudinary, Resend, and Twilio accounts (optional for local development)

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/ReSource.git
cd ReSource

cd ReSource-Backend && npm install
cd ../ReSource-Frontend && npm install
cd ../ReSource-Collector-Frontend && npm install
```

### 2. Configure environment files

```bash
cp ReSource-Backend/.env.example ReSource-Backend/.env
cp ReSource-Frontend/.env.example ReSource-Frontend/.env
cp ReSource-Collector-Frontend/.env.example ReSource-Collector-Frontend/.env
```

Fill in your own values. Never commit `.env` files.

### 3. Set up the database

```bash
cd ReSource-Backend
npx prisma migrate dev
npx prisma db seed   # optional
```

### 4. Start all three applications

```bash
# Terminal 1
cd ReSource-Backend && npm run dev

# Terminal 2
cd ReSource-Frontend && npm run dev

# Terminal 3
cd ReSource-Collector-Frontend && npm run dev
```

| Service | URL |
|---------|-----|
| Backend API | http://localhost:5000 |
| User frontend | http://localhost:5173 |
| Collector frontend | http://localhost:5174 |

For a complete walkthrough, including Firebase, Cloudinary, Resend, and Twilio setup, see [SETUP.md](./SETUP.md).

---

## Environment Variables

### Backend (`ReSource-Backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Long random secret used to sign JWTs |
| `PORT` | No | HTTP port (default `5000`) |
| `NODE_ENV` | No | `development` or `production` |
| `BACKEND_URL` | Yes | Public backend URL used in email links |
| `FRONTEND_URL` | Yes | Public user-frontend URL used in redirects |
| `COLLECTOR_FRONTEND_URL` | No | Public collector-frontend URL |
| `CORS_ORIGINS` | No | Extra comma-separated allowed origins |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `RESEND_API_KEY` | Yes | Resend API key |
| `RESEND_FROM_EMAIL` | Yes | Verified sender address |
| `TWILIO_ACCOUNT_SID` | For SMS | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | For SMS | Twilio auth token |
| `TWILIO_PHONE_NUMBER` | For SMS | Twilio sender number |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | For push | Path to a Firebase service-account JSON file |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | For push | Full service-account JSON as a string (PaaS-friendly) |

### User frontend (`ReSource-Frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_BASE_URL` | Backend API base URL, e.g. `http://localhost:5000/api` |
| `VITE_BACKEND_URI` | Backend root URL for Socket.IO |
| `VITE_FIREBASE_*` | Firebase Web App configuration |
| `VITE_FIREBASE_VAPID_KEY` | Web Push certificate key |

### Collector frontend (`ReSource-Collector-Frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_BASE_URL` | Backend API base URL |
| `VITE_BACKEND_URI` | Backend root URL for Socket.IO |
| `VITE_USER_FRONTEND_URL` | URL of the user frontend for cross-app links |
| `VITE_FIREBASE_*` | Firebase Web App configuration |
| `VITE_FIREBASE_VAPID_KEY` | Web Push certificate key |

> Firebase Web App configuration is not a server secret, but it is project-specific. Keep it in `.env` so the repository remains reusable.

---

## Database

The data model is defined in [`ReSource-Backend/prisma/schema.prisma`](./ReSource-Backend/prisma/schema.prisma).

Core entities:

- `User` — users, recyclers, moderators, admins
- `Recycler` — recycler organisation profile linked to a user
- `Driver` — collector account with vehicle and location data
- `WasteCategory` — recyclable material categories
- `WasteListing` — a seller's waste listing
- `WasteListingImage` — listing images
- `PickupRequest` — recycler's booking for a listing
- `Delivery` — driver assignment and delivery lifecycle
- `Transaction` — price, delivery charge, payment status
- `ImpactRecord` — weight and carbon offset per completed transaction
- `Notification` — in-app notifications
- `PushToken` — Firebase device tokens

See [docs/DATABASE.md](./docs/DATABASE.md) for the ER diagram and field-level reference.

---

## Running the Applications

| Application | Command | Default Port |
|-------------|---------|--------------|
| Backend | `npm run dev` | 5000 |
| User frontend | `npm run dev` | 5173 |
| Collector frontend | `npm run dev` | 5174 |

The backend must be running before either frontend can authenticate or load data.

---

## API and Real-Time Events

The backend exposes a REST API under `/api`.

| Base path | Responsibility |
|-----------|----------------|
| `/api/auth` | Registration, login, email verification, password management |
| `/api/profile` | User, recycler, and moderator profiles |
| `/api/listings` | Waste listing CRUD, search, filters |
| `/api/waste-categories` | Category management |
| `/api/recycler` | Recycler onboarding and profile |
| `/api/pickup` | Pickup request, accept, reject |
| `/api/delivery` | Delivery details |
| `/api/driver` | Driver auth, deliveries, earnings, impact |
| `/api/admin` | Moderation, verification, manual dispatch |
| `/api/impact` | Impact summaries, categories, leaderboards |
| `/api/push` | Push token registration |

Socket.IO events used by the collector app:

| Event | Direction | Purpose |
|-------|-----------|---------|
| `joinDriverRoom` | Client → Server | Join the driver's private room |
| `pickup_offer` | Server → Client | New pickup offer for the driver |
| `pickup_offer_expired` | Server → Client | The current offer timed out |

See [API_REFERENCE.md](./API_REFERENCE.md) for endpoint-level documentation.

---

## How Pickup Dispatch Works

When a recycler requests a pickup:

1. The listing is locked (`pending`) and a pickup, delivery, and transaction are created in one database transaction.
2. Active, idle drivers are loaded and scored.
3. Drivers outside a 15 km radius are excluded.
4. Drivers whose vehicle capacity is below the listing weight are excluded.
5. Remaining drivers are grouped into distance bands:
   - `0–2 km`
   - `2–5 km`
   - `5–15 km`
6. Within each band, drivers are ordered by vehicle suitability for that distance.
7. The first driver receives a `pickup_offer` over Socket.IO.
8. If the driver rejects or does not respond within 30 seconds, the offer moves to the next driver.
9. If no driver accepts, the pickup is marked `cancelled` and appears in the moderator "unassigned listings" queue.
10. A moderator can retry automatic dispatch or assign a driver manually.

Vehicle capacity assumptions:

| Vehicle | Capacity |
|---------|----------|
| Cycle | 50 kg |
| Bike | 100 kg |
| Scooter | 150 kg |
| Van | 250 kg |

---

## Impact Tracking

When a driver marks a delivery as `delivered`, the backend:

1. Marks the pickup as `completed`.
2. Marks the transaction as `paid`.
3. Marks the listing as `completed`.
4. Creates an `ImpactRecord` for the seller and recycler.
5. Returns the driver to `idle`.

Carbon offset is calculated as:

```text
carbon_offset = emission_factor(category) × weight_in_kg
```

Default emission factors:

| Category | Factor |
|----------|--------|
| Paper | 1.0 |
| Plastic | 2.0 |
| Metal | 2.5 |
| E-waste | 1.5 |
| Glass | 0.4 |

Categories not present in the factor map receive a factor of `0`. These values are project assumptions, not audited environmental constants.

---

## Available Scripts

| Directory | Script | Description |
|-----------|--------|-------------|
| Backend | `npm run dev` | Start with Nodemon |
| Backend | `npx prisma migrate dev` | Create/apply development migrations |
| Backend | `npx prisma migrate deploy` | Apply migrations in production |
| Backend | `npx prisma db seed` | Seed sample drivers |
| User frontend | `npm run dev` | Start Vite dev server |
| User frontend | `npm run build` | Production build |
| User frontend | `npm run lint` | ESLint |
| User frontend | `npm run preview` | Preview production build |
| Collector frontend | `npm run dev` | Start Vite dev server |
| Collector frontend | `npm run build` | Production build |
| Collector frontend | `npm run lint` | ESLint |
| Collector frontend | `npm run preview` | Preview production build |

---

## Deployment

Recommended shape:

- **Frontends:** Vercel or any static host
- **Backend:** Render, Railway, Fly.io, or a VPS with PM2
- **Database:** Neon, Supabase, Railway, or managed PostgreSQL
- **Uploads:** Cloudinary
- **Push:** Firebase Cloud Messaging
- **Email:** Resend
- **SMS:** Twilio

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions and a production checklist.

---

## Security

This repository is a cleaned public release. It does **not** contain production credentials, private keys, `.env` files, or the Firebase service-account key.

If you are publishing a fork or reusing this project:

- Generate your own credentials for every external service.
- Never commit `.env`, `serviceAccountKey.json`, or `public/firebase-config.js`.
- Restrict your Firebase Web API key to your own domains.
- Use a long random `JWT_SECRET`.
- Review [SECURITY.md](./SECURITY.md) before deploying.

> **Important:** If this repository previously existed as a private repository with committed secrets, do not publish its old Git history. Create a fresh repository or a new orphan branch containing only the cleaned working tree. See [SECURITY.md](./SECURITY.md#publishing-a-clean-history).

---

## Known Limitations

- No real payment gateway integration; transactions are recorded but not charged.
- No automated test suite; the project was validated manually.
- No rate limiting or CAPTCHA on authentication endpoints.
- No in-app chat between users, recyclers, and drivers.
- No live map tracking; locations are stored as JSON strings and distances use the Haversine formula.
- Push notifications require HTTPS in production.
- Driver SMS reset depends on Twilio availability and regional regulations.
- Carbon-offset factors are simplified project assumptions.
- The landing-page partner cards reference `partner-2.jpg`, `partner-3.jpg`, and `partner-4.jpg`, which are not included in the repository. Add your own images or update `src/styles/pages/_landing.scss`.
- Socket.IO driver rooms are joined using a client-supplied driver ID; the socket handshake is not authenticated.
- The legacy delivery-status repair runs on every backend startup (idempotent).

---

## Roadmap

- Payment gateway integration (eSewa, Khalti, Stripe)
- Automated unit, integration, and end-to-end tests
- In-app chat and notifications centre
- Live map tracking for pickups and deliveries
- Rating and review system
- Admin analytics dashboard
- Docker Compose for local development
- CI/CD with GitHub Actions
- Redis adapter for horizontally scaled Socket.IO
- Mobile applications with React Native or Flutter

---

## Documentation

| Document | Contents |
|----------|----------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System design, data model, flows, design decisions |
| [API_REFERENCE.md](./API_REFERENCE.md) | REST endpoints, auth, errors, Socket.IO events |
| [SETUP.md](./SETUP.md) | Local development setup |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Production deployment |
| [SECURITY.md](./SECURITY.md) | Secret management and vulnerability reporting |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Contribution workflow and coding standards |
| [docs/DATABASE.md](./docs/DATABASE.md) | Database schema reference |
| [docs/FLOWS.md](./docs/FLOWS.md) | End-to-end user and system flows |

---

## Contributors

- **Kritish Dhakal** — Project Lead & Developer

---

## License

Released under the [MIT License](./LICENSE).

---

## Acknowledgements

- React, Vite, Express, Prisma, PostgreSQL, and Socket.IO communities
- Firebase, Cloudinary, Resend, and Twilio for the free tiers used during development
- OpenStreetMap Nominatim for location search
