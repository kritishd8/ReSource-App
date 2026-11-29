# ReSource Backend

Express 5 REST API and Socket.IO server for the ReSource waste recycling marketplace.

---

## Overview

The backend is the single source of truth for:

- Authentication and role-based authorisation
- Waste listings and categories
- Recycler onboarding and verification
- Pickup dispatch and driver offers
- Delivery lifecycle
- Transactions and impact records
- Moderator and admin actions
- Push notifications, email, and SMS

---

## Tech Stack

| Concern | Technology |
|---------|-----------|
| Runtime | Node.js (ESM) |
| Framework | Express 5 |
| ORM | Prisma 6 |
| Database | PostgreSQL |
| Real-time | Socket.IO 4 |
| Auth | JWT in HttpOnly cookies + bcrypt |
| Validation | express-validator |
| Uploads | Multer (memory) → Cloudinary |
| Email | Resend |
| SMS | Twilio |
| Push | Firebase Admin SDK |

---

## Structure

```text
ReSource-Backend/
├── config/
│   └── firebase.js          # Firebase Admin initialisation
├── prisma/
│   ├── migrations/          # SQL migrations
│   ├── schema.prisma        # Data model
│   └── seed.js              # Optional sample drivers
├── src/
│   ├── controllers/         # Request handlers
│   ├── middleware/          # Auth, uploads, role checks
│   ├── routes/              # Express routers
│   ├── services/            # Push notification service
│   └── utils/               # Pricing, geo, queue, email, SMS
├── index.js                 # Entry point
├── .env.example
└── package.json
```

### Modules

| Module | Responsibility |
|--------|----------------|
| `auth` | Registration, login, email verification, password reset |
| `profile` | User, recycler, and moderator profiles |
| `listings` | Listing CRUD, search, filters, images |
| `waste-categories` | Category management |
| `recycler` | Recycler onboarding and profile |
| `pickup` | Pickup request, accept, reject |
| `delivery` | Delivery details |
| `driver` | Driver auth, deliveries, earnings, impact |
| `admin` | Moderation, verification, manual dispatch |
| `impact` | Summaries, category breakdown, leaderboards |
| `push` | Firebase token registration |

---

## Environment

Copy `.env.example` to `.env` and fill in your own values.

Required for a minimal local setup:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/resource?schema=public"
JWT_SECRET="a-long-random-string"
BACKEND_URL="http://localhost:5000"
FRONTEND_URL="http://localhost:5173"
```

External services:

- `CLOUDINARY_*` for uploads
- `RESEND_*` for email
- `TWILIO_*` for SMS
- `FIREBASE_SERVICE_ACCOUNT_PATH` or `FIREBASE_SERVICE_ACCOUNT_JSON` for push

See [SETUP.md](../SETUP.md) for details.

> Never commit `.env` or `config/serviceAccountKey.json`.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with Nodemon |
| `npx prisma generate` | Generate the Prisma client |
| `npx prisma migrate dev` | Create and apply development migrations |
| `npx prisma migrate deploy` | Apply migrations in production |
| `npx prisma db seed` | Seed sample drivers |
| `npx prisma studio` | Open Prisma Studio |

There is currently no automated test script.

---

## Authentication

Two JWT cookie families are used:

| Cookie | Audience |
|--------|----------|
| `user_token` | Users, recyclers, moderators, admins |
| `driver_token` | Drivers |

Tokens are HttpOnly and are also accepted as `Authorization: Bearer <token>`.

Middleware:

- `authenticate`
- `authenticateDriver`
- `authorizeRoles(...)`
- `adminOnly`
- `moderatorOrAdmin`
- `blockSuspended`
- `requireVerifiedRecycler`

---

## Dispatch

Pickup dispatch is implemented in:

- `src/utils/driverQueue.js` — distance bands and vehicle capacity
- `src/utils/assignment.js` — sequential offers and 30-second timeout
- `src/controllers/pickup.controller.js` — request, accept, reject

Active offers are stored in an in-memory `Map`. This is simple and fast for a single instance, but it is not shared across multiple backend instances.

See [ARCHITECTURE.md](../ARCHITECTURE.md#6-pickup-dispatch) for the full flow.

---

## Database

Schema: [`prisma/schema.prisma`](./prisma/schema.prisma)

Documentation: [docs/DATABASE.md](../docs/DATABASE.md)

```bash
npx prisma migrate dev
npx prisma db seed
```

---

## API

All routes are under `/api`.

| Base path | Module |
|-----------|--------|
| `/api/auth` | Authentication |
| `/api/profile` | Profiles |
| `/api/listings` | Listings |
| `/api/waste-categories` | Categories |
| `/api/recycler` | Recycler onboarding |
| `/api/pickup` | Pickup dispatch |
| `/api/delivery` | Delivery details |
| `/api/driver` | Driver operations |
| `/api/admin` | Moderation |
| `/api/impact` | Impact and leaderboards |
| `/api/push` | Push tokens |

Full reference: [API_REFERENCE.md](../API_REFERENCE.md)

---

## Deployment

See [DEPLOYMENT.md](../DEPLOYMENT.md).

Production checklist:

- Set `NODE_ENV=production`
- Use a long random `JWT_SECRET`
- Run `npx prisma migrate deploy`
- Configure `CORS_ORIGINS`, `FRONTEND_URL`, and `COLLECTOR_FRONTEND_URL`
- Provide the Firebase service account through a secret file or environment variable
- Use HTTPS so secure cookies work

---

## Security Notes

- Do not commit real credentials.
- Remove or protect `/api/test/*` routes in production.
- Add rate limiting to authentication endpoints.
- Review [SECURITY.md](../SECURITY.md) before deploying.
