# Architecture Guide

This document explains how ReSource is structured, how requests move through the system, and why key design decisions were made.

---

## 1. System Context

ReSource is a three-application system backed by a single REST/WebSocket API and a PostgreSQL database.

```mermaid
flowchart LR
    U[User / Recycler<br/>Browser or PWA] --> FE[ReSource-Frontend]
    M[Moderator / Admin<br/>Browser] --> FE
    D[Driver / Collector<br/>Mobile Browser or PWA] --> CE[ReSource-Collector-Frontend]

    FE -->|HTTPS REST| API[ReSource-Backend]
    CE -->|HTTPS REST| API
    CE <-->|Socket.IO| API

    API --> DB[(PostgreSQL)]
    API --> CL[Cloudinary]
    API --> FCM[Firebase Cloud Messaging]
    API --> RS[Resend]
    API --> TW[Twilio]
```

### Application responsibilities

| Application | Responsibility |
|-------------|----------------|
| **ReSource-Frontend** | Marketplace browsing, listing management, recycler onboarding, impact dashboards, moderator/admin console |
| **ReSource-Collector-Frontend** | Driver authentication, real-time pickup offers, active delivery management, earnings and history |
| **ReSource-Backend** | API, authentication, authorisation, dispatch logic, delivery lifecycle, impact calculation, external integrations |

---

## 2. Backend Layering

```text
HTTP request
    │
    ▼
Route (src/routes/*.routes.js)
    │
    ├── Middleware (auth, role checks, uploads, validation)
    ▼
Controller (src/controllers/*.controller.js)
    │
    ├── Prisma Client
    ├── Utility modules (pricing, geo, queue, email, SMS)
    └── Services (push notifications)
    ▼
PostgreSQL / external services
```

### Directory map

| Path | Purpose |
|------|---------|
| `index.js` | Express app, Socket.IO server, CORS, route registration, startup repair |
| `config/firebase.js` | Firebase Admin initialisation from env or JSON key |
| `prisma/schema.prisma` | Database schema |
| `prisma/migrations/` | SQL migrations |
| `src/routes/` | Express routers |
| `src/controllers/` | Request handlers and business logic |
| `src/middleware/` | Authentication, role checks, Multer upload middleware |
| `src/services/` | Firebase push delivery |
| `src/utils/` | Pricing, distance, driver queue, delivery status, email, Twilio, Cloudinary |

### Design note: controller-centric logic

Most business logic lives in controllers rather than a separate service layer. This keeps the project approachable for a Final Year Project, but a larger production system would benefit from extracting domain services (for example `PickupService`, `DeliveryService`, `ImpactService`) and sharing a single Prisma client.

---

## 3. Authentication and Authorisation

### Token model

ReSource uses two independent JWT cookie families:

| Cookie | Audience | Default lifetime |
|--------|----------|------------------|
| `user_token` | Users, recyclers, moderators, admins | 1 day, or 30 days with "remember me" |
| `driver_token` | Drivers | 1 day, or 30 days with "remember me" |

Tokens are stored in **HttpOnly cookies**, which prevents JavaScript from reading them. The frontends send requests with `withCredentials: true`.

In production the cookies use:

- `secure: true`
- `sameSite: "none"`
- `partitioned: true` where supported

This combination is required for cross-site cookies between a Vercel frontend and a separately hosted backend.

### Middleware chain

```text
authenticate
  ├── verify JWT from cookie or Authorization header
  ├── load user
  └── attach req.user

authorizeRoles("recycler")
  └── reject if req.user.role is not allowed

moderatorOrAdmin
  └── allow moderator or admin

adminOnly
  └── allow admin only

authenticateDriver
  ├── verify driver JWT
  └── attach req.driver
```

Additional checks:

- `blockSuspended` rejects suspended users.
- `requireVerifiedRecycler` gates recycler-only actions.
- `requireVerifiedEmail` is used during recycler onboarding.

### Registration and verification flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB
    participant Resend

    Client->>API: POST /api/auth/register
    API->>DB: Create user with bcrypt password hash
    API->>DB: Store email verification token + expiry
    API->>Resend: Send verification email
    API-->>Client: 201 + HttpOnly user_token

    Client->>API: GET /api/auth/verify-email?token=...
    API->>DB: Validate token and expiry
    API->>DB: Set email_verified = true
    API-->>Client: Redirect to frontend dashboard
```

### Password reset

- **Users and recyclers:** email-based reset through Resend.
- **Drivers:** SMS-based reset through Twilio, using the driver's registered phone number.

Reset tokens are random 32-byte hex strings with a one-hour expiry.

---

## 4. Data Model

```mermaid
erDiagram
    User ||--o{ WasteListing : creates
    User ||--o| Recycler : has
    User ||--o{ Notification : receives
    User ||--o{ PushToken : registers
    User ||--o{ ImpactRecord : seller

    Recycler ||--o{ PickupRequest : requests
    Recycler ||--o{ ImpactRecord : recycler

    WasteCategory ||--o{ WasteListing : classifies
    WasteCategory ||--o{ ImpactRecord : classifies

    WasteListing ||--o{ WasteListingImage : has
    WasteListing ||--o{ PickupRequest : booked_by

    PickupRequest ||--o| Delivery : produces
    PickupRequest ||--o| Transaction : produces

    Driver ||--o{ Delivery : fulfils
    Driver ||--o{ PushToken : registers

    Transaction ||--o| ImpactRecord : creates
```

### Enumerations

| Enum | Values |
|------|--------|
| `Role` | `user`, `recycler`, `moderator`, `admin` |
| `ListingStatus` | `active`, `pending`, `completed` |
| `PickupStatus` | `requested`, `searching`, `accepted`, `completed`, `cancelled` |
| `DeliveryStatus` | `heading_to_pickup`, `picked_up`, `delivered`, `cancelled` |
| `PaymentStatus` | `pending`, `paid` |
| `VehicleType` | `bike`, `cycle`, `scooter`, `van` |

Full field-level documentation is in [docs/DATABASE.md](./docs/DATABASE.md).

---

## 5. Listing Lifecycle

```mermaid
stateDiagram-v2
    [*] --> active: user creates listing
    active --> pending: recycler requests pickup
    pending --> active: pickup cancelled / reassigned
    pending --> completed: delivery completed
    completed --> [*]
```

- Only `active` listings can be booked.
- Booking a listing sets `buyer_id` and `status = pending`.
- A cancelled pickup may return the listing to `active` through the moderator flow.
- Completing delivery marks the listing `completed`.

---

## 6. Pickup Dispatch

### Sequence

```mermaid
sequenceDiagram
    participant Recycler
    participant API
    participant DB
    participant Socket
    participant Driver

    Recycler->>API: POST /api/pickup/request/:listingId
    API->>DB: Lock listing, create pickup + delivery + transaction
    API->>DB: Load active idle drivers
    API->>API: Filter by 15 km radius and vehicle capacity
    API->>API: Order by distance band and vehicle priority
    API->>Socket: Emit pickup_offer to first driver
    Socket-->>Driver: pickup_offer

    alt Driver accepts
        Driver->>API: POST /api/pickup/accept/:pickupId
        API->>DB: Assign driver, mark pickup accepted
        API->>DB: Set driver busy
    else Driver rejects
        Driver->>API: POST /api/pickup/reject/:pickupId
        API->>Socket: Emit offer to next driver
    else 30-second timeout
        API->>Socket: Emit pickup_offer_expired
        API->>Socket: Emit offer to next driver
    else Queue exhausted
        API->>DB: Mark pickup cancelled
        Note over API: Listing appears in moderator unassigned queue
    end
```

### Queue construction

`buildDriverQueue` in `src/utils/driverQueue.js`:

1. Parse driver and pickup locations from JSON strings.
2. Compute Haversine distance.
3. Drop drivers beyond 15 km.
4. Drop drivers whose vehicle capacity is below the listing weight.
5. Split into bands:
   - `0–2 km`: cycle, bike, scooter, van
   - `2–5 km`: bike, scooter, van, cycle
   - `5–15 km`: van, scooter, bike, cycle
6. Sort each vehicle group by distance.
7. Concatenate bands.

### Offer timeout

`src/utils/assignment.js` keeps an in-memory `Map` of active offers:

```js
activeOffers.set(pickupId, {
  queue,
  currentIndex,
  listing,
  recycler,
  timer,
});
```

A 30-second timer advances the queue. Offers are intentionally sequential rather than broadcast so that only one driver is responsible for a pickup at a time.

> **Operational note:** active offers are stored in process memory. A multi-instance deployment needs a shared store (Redis) or sticky sessions.

---

## 7. Delivery Lifecycle

```mermaid
stateDiagram-v2
    [*] --> heading_to_pickup: driver accepts offer
    heading_to_pickup --> picked_up: driver collects waste
    picked_up --> delivered: driver delivers to recycler
    heading_to_pickup --> cancelled: pickup cancelled
    picked_up --> cancelled: delivery cancelled
    delivered --> [*]
```

On `delivered`, the backend performs a single Prisma transaction:

1. Set `Delivery.delivered_at`.
2. Set `PickupRequest.status = completed` and `completion_time`.
3. Set `Transaction.payment_status = paid` and `completed_at`.
4. Set `WasteListing.status = completed`.
5. Create an `ImpactRecord`.
6. Set the driver back to `idle`.
7. Send push notifications to seller and recycler.

Legacy statuses (`assigned`, `heading_to_recycler`) are repaired at startup by `repairLegacyDeliveryStatuses`.

---

## 8. Impact Calculation

```text
weight_kg = listing.quantity (normalised to kg where applicable)
carbon_offset = emission_factor(category_name) × weight_kg
```

Emission factors are hard-coded in `driver.controller.js`:

| Category | Factor |
|----------|--------|
| paper | 1.0 |
| plastic | 2.0 |
| metal | 2.5 |
| e-waste | 1.5 |
| glass | 0.4 |
| other | 0.0 |

Impact records power:

- Lifetime totals per user and recycler
- Category breakdown charts
- Monthly and yearly leaderboards
- Personal rank
- Driver lifetime impact statistics

---

## 9. Real-Time Layer

Socket.IO is used only for driver dispatch.

```text
Driver app connects → socket.emit("joinDriverRoom", driverId)
Server joins room "driver_<id>"
Backend emits to room "driver_<id>"
```

| Event | Payload | Purpose |
|-------|---------|---------|
| `joinDriverRoom` | `driverId` | Register the socket in the driver's private room |
| `pickup_offer` | pickup, listing, location, price, recycler, quantity | Offer a pickup |
| `pickup_offer_expired` | pickup, message | Notify the driver that the offer timed out |

The backend also uses Socket.IO CORS with the same origin allow-list as the REST API.

---

## 10. Pricing

`src/utils/pricing.js` calculates delivery charges:

```text
delivery_charge = max(50, 40 + weight_kg × 8)
```

- Base charge: 40
- Per-kg rate: 8
- Minimum charge: 50
- Distance is currently stored as `0`; the pricing model is weight-only.

The frontends use the same formula for previews, while the backend recalculates and stores the authoritative value when a pickup is requested.

---

## 11. External Integrations

| Service | Used for | Configuration |
|---------|----------|---------------|
| **Cloudinary** | Listing images, profile images, recycler documents | `CLOUDINARY_*` |
| **Firebase Admin** | Push notifications | `FIREBASE_SERVICE_ACCOUNT_PATH` or `FIREBASE_SERVICE_ACCOUNT_JSON` |
| **Firebase Web SDK** | Browser push registration | `VITE_FIREBASE_*`, `VITE_FIREBASE_VAPID_KEY` |
| **Resend** | Verification and reset emails | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` |
| **Twilio** | Driver password-reset SMS | `TWILIO_*` |
| **OpenStreetMap Nominatim** | Location search in the frontends | No key required |

All integrations degrade gracefully where possible:

- Firebase Admin logs a warning and disables push if no key is configured.
- The frontends skip push registration if Firebase config is missing.

---

## 12. Frontend Architecture

Both frontends share a similar structure:

- **Vite + React 19**
- **React Router 7** with lazy-loaded pages
- **Axios instance** in `src/hooks/api.js` with `withCredentials: true`
- **Context providers** for loading, document title, toasts, and confirmations
- **Route guards** for role-based access
- **i18next** for English and Nepali
- **Sass** partials organised by layer
- **vite-plugin-pwa** for installability and offline fallback

### User frontend route guards

| Guard | Allows |
|-------|--------|
| `UserOnly` | `user` |
| `RecyclerOnly` | `recycler` |
| `ModeratorOrAdminOnly` | `moderator`, `admin` |
| `AdminOnly` | `admin` |

### State management

There is no Redux or Zustand. State is handled with:

- `useMe` — current authenticated user
- `useDriver` — current authenticated driver
- Context providers for UI state
- Local component state for forms and modals

This keeps the project small and readable, at the cost of some repeated fetching.

---

## 13. Design Decisions and Trade-offs

| Decision | Rationale | Trade-off |
|----------|-----------|-----------|
| Separate frontend for drivers | Driver UX is real-time and mobile-first | Two frontends to maintain |
| Sequential driver offers | Avoids multiple drivers accepting the same pickup | Slower if drivers are unresponsive |
| In-memory offer map | Simple and fast for a single server | Not horizontally scalable without Redis |
| JSON location strings | Avoids PostGIS complexity | No spatial indexes or database-level geo queries |
| Weight-only delivery pricing | Understandable for users | Distance is not yet priced |
| No payment gateway | Keeps the prototype focused on logistics and impact | Transactions are recorded but not charged |
| Controller-heavy backend | Fast to build and easy to follow | Less reusable than a service layer |
| HttpOnly cookies | Protects tokens from XSS | Requires careful CORS and SameSite configuration |
| Startup status repair | Handles legacy data safely | Adds startup work and log noise |

---

## 14. Scalability Considerations

- The REST API is stateless apart from the in-memory offer map.
- JWT auth allows multiple backend instances behind a load balancer.
- For multiple instances, move active offers to Redis and add the Socket.IO Redis adapter.
- Add indexes on frequently filtered columns: `listing.status`, `listing.category_id`, `listing.user_id`, `pickup.listing_id`, `delivery.driver_id`, `impact.record_date`.
- Cloudinary offloads file storage.
- Pagination is offset-based; cursor pagination would scale better for very large datasets.
- Consider a job queue for emails, SMS, and push notifications instead of awaiting them in request handlers.

---

## 15. Failure Modes

| Failure | Current behaviour |
|---------|-------------------|
| No drivers available | Pickup becomes `cancelled`; moderator can retry or assign manually |
| Driver does not respond | 30-second timeout moves to the next driver |
| Backend restarts during dispatch | In-memory offer is lost; pickup remains `searching` until repaired manually |
| Firebase key missing | Push disabled with a warning; rest of the API works |
| Cloudinary unavailable | Upload fails; request returns an error |
| Resend/Twilio unavailable | Email/SMS fails; API returns an error for that action |
| Invalid legacy delivery status | Startup repair normalises known legacy values |

---

## 16. Related Documents

- [README.md](./README.md)
- [API_REFERENCE.md](./API_REFERENCE.md)
- [docs/DATABASE.md](./docs/DATABASE.md)
- [docs/FLOWS.md](./docs/FLOWS.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [SECURITY.md](./SECURITY.md)
