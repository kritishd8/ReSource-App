# End-to-End Flows

This document walks through the main user and system flows in ReSource.

---

## 1. Registration and Email Verification

```mermaid
sequenceDiagram
    participant U as User
    participant FE as User Frontend
    participant API as Backend
    participant DB as PostgreSQL
    participant R as Resend

    U->>FE: Fill registration form
    FE->>API: POST /api/auth/register
    API->>API: Validate input
    API->>DB: Check email uniqueness
    API->>API: Hash password with bcrypt
    API->>DB: Create User + verification token
    API->>R: Send verification email
    API-->>FE: 201 + user_token cookie
    FE-->>U: Redirect to dashboard

    U->>R: Open verification link
    R->>API: GET /api/auth/verify-email?token=...
    API->>DB: Validate token and expiry
    API->>DB: Set email_verified = true
    API-->>U: Redirect to /dashboard?verified=true
```

### Notes

- Passwords are hashed with bcrypt (cost factor 12).
- Verification tokens expire.
- Unverified users can log in, but certain actions require verification.
- Recyclers must verify their email before onboarding.

---

## 2. Recycler Onboarding and Approval

```mermaid
sequenceDiagram
    participant R as Recycler
    participant FE as User Frontend
    participant API as Backend
    participant C as Cloudinary
    participant DB as PostgreSQL
    participant M as Moderator

    R->>FE: Complete recycler form
    FE->>API: POST /api/recycler/onboarding (multipart)
    API->>C: Upload documents
    C-->>API: Document URLs
    API->>DB: Create Recycler profile
    API-->>FE: 201 Created

    M->>FE: Open recycler dashboard
    FE->>API: GET /api/profile/recycler-profiles
    API-->>FE: Recycler list
    M->>FE: Review documents
    FE->>API: GET /api/profile/recycler/documents/:userId
    M->>FE: Approve
    FE->>API: PUT /api/admin/recyclers/:id/approve
    API->>DB: Set verified_status = true
```

### Rules

- A recycler profile is linked one-to-one with a `User`.
- `verified_status` starts as `false`.
- Unverified recyclers cannot request pickups.
- Documents are stored in Cloudinary and referenced as a JSON array.

---

## 3. Creating a Waste Listing

```mermaid
sequenceDiagram
    participant U as User
    participant FE as User Frontend
    participant API as Backend
    participant C as Cloudinary
    participant DB as PostgreSQL

    U->>FE: Fill listing form
    FE->>FE: Suggest delivery price from weight
    U->>FE: Upload up to 5 images
    FE->>API: POST /api/listings (multipart)
    API->>API: Validate fields and ownership
    API->>C: Upload images
    C-->>API: Image URLs
    API->>DB: Create WasteListing + images
    API-->>FE: 201 + listing
    FE-->>U: Show listing
```

### Listing fields

- Title and description
- Category
- Quantity and unit
- Optional price
- Pickup location (JSON with name, latitude, longitude)
- Pickup times
- Up to five images

### Delivery pricing preview

```text
delivery_charge = max(50, 40 + weight_kg × 8)
```

The backend recalculates the authoritative charge when a pickup is requested.

---

## 4. Browsing and Booking a Pickup

```mermaid
sequenceDiagram
    participant R as Recycler
    participant FE as User Frontend
    participant API as Backend
    participant DB as PostgreSQL
    participant S as Socket.IO
    participant D as Driver

    R->>FE: Search/filter listings
    FE->>API: GET /api/listings/filter
    API-->>FE: Paginated listings
    R->>FE: Open listing and request pickup
    FE->>API: POST /api/pickup/request/:listingId
    API->>DB: Transaction: lock listing, create pickup/delivery/transaction
    API->>DB: Load active idle drivers
    API->>API: Build geo/vehicle queue
    API->>S: Emit pickup_offer to first driver
    S-->>D: pickup_offer
```

### What happens in the database transaction

1. Verify the listing exists and is `active`.
2. Set listing `status = pending` and `buyer_id`.
3. Create `PickupRequest`.
4. Create `Delivery` with no driver.
5. Create `Transaction` with `payment_status = pending`.
6. Calculate and store delivery charge.

If any step fails, the transaction rolls back.

---

## 5. Driver Offer Loop

```mermaid
sequenceDiagram
    participant API as Backend
    participant S as Socket.IO
    participant D1 as Driver 1
    participant D2 as Driver 2
    participant DB as PostgreSQL

    API->>S: pickup_offer to Driver 1
    S-->>D1: Offer
    alt Driver 1 accepts
        D1->>API: POST /api/pickup/accept/:pickupId
        API->>DB: Assign driver, set pickup accepted, driver busy
    else Driver 1 rejects
        D1->>API: POST /api/pickup/reject/:pickupId
        API->>S: pickup_offer to Driver 2
    else 30-second timeout
        API->>S: pickup_offer_expired to Driver 1
        API->>S: pickup_offer to Driver 2
    else Queue exhausted
        API->>DB: pickup_status = cancelled
        Note over API: Listing appears in unassigned queue
    end
```

### Queue ordering

1. Distance bands: `0–2 km`, `2–5 km`, `5–15 km`.
2. Within each band, vehicle priority differs:
   - Short range: cycle, bike, scooter, van
   - Mid range: bike, scooter, van, cycle
   - Long range: van, scooter, bike, cycle
3. Within each vehicle group, nearest driver first.

### Failure handling

If no driver accepts, the pickup is cancelled. Moderators can:

- Retry automatic dispatch (`POST /api/admin/re-request-pickup/:listingId`).
- View nearby drivers (`GET /api/admin/nearby-drivers/:listingId`).
- Assign a driver manually (`POST /api/admin/assign-driver/:listingId`).

---

## 6. Delivery Lifecycle

```mermaid
sequenceDiagram
    participant D as Driver
    participant CE as Collector Frontend
    participant API as Backend
    participant DB as PostgreSQL
    participant FCM as Firebase
    participant U as Seller
    participant R as Recycler

    D->>CE: Start delivery
    CE->>API: PUT /api/driver/deliveries/:id/status {heading_to_pickup}
    API->>DB: Update status
    API->>FCM: Notify seller and recycler

    D->>CE: Mark picked up
    CE->>API: PUT .../status {picked_up}
    API->>DB: Set picked_up_at
    API->>FCM: Notify seller and recycler

    D->>CE: Mark delivered
    CE->>API: PUT .../status {delivered}
    API->>DB: Transaction: complete pickup, transaction, listing
    API->>DB: Create ImpactRecord
    API->>DB: Set driver idle
    API->>FCM: Notify seller and recycler
```

### Status rules

```text
heading_to_pickup → picked_up → delivered
heading_to_pickup → cancelled
picked_up → cancelled
delivered → final
```

- `delivered` cannot be applied twice.
- Cancelling does not create an impact record.
- Only the assigned driver can update a delivery.

---

## 7. Impact Record Creation

Triggered automatically when a delivery is marked `delivered`.

```mermaid
flowchart TD
    A[Delivery marked delivered] --> B[Complete PickupRequest]
    B --> C[Mark Transaction paid]
    C --> D[Mark WasteListing completed]
    D --> E[Read category and weight]
    E --> F[Look up emission factor]
    F --> G[Create ImpactRecord]
    G --> H[Set driver idle]
    H --> I[Send push notifications]
```

### Calculation

```text
carbon_offset = emission_factor(category_name) × weight_kg
```

| Category | Factor |
|----------|--------|
| paper | 1.0 |
| plastic | 2.0 |
| metal | 2.5 |
| e-waste | 1.5 |
| glass | 0.4 |
| other | 0.0 |

Categories are matched by lower-cased category name. Custom category names receive a factor of `0` unless the map is extended.

---

## 8. Impact Dashboard and Leaderboard

```mermaid
sequenceDiagram
    participant U as User/Recycler
    participant FE as User Frontend
    participant API as Backend
    participant DB as PostgreSQL

    U->>FE: Open impact page
    FE->>API: GET /api/impact/:role/:id/summary
    API->>DB: Aggregate weight, carbon, count
    API-->>FE: Lifetime totals + monthly rank

    FE->>API: GET /api/impact/:role/:id/categories
    API->>DB: Group by category
    API-->>FE: Chart data

    FE->>API: GET /api/impact/:role/:id/recent
    API-->>FE: Recent records

    FE->>API: GET /api/impact/:role/leaderboard
    API-->>FE: Ranked users/recyclers
```

### Leaderboard periods

- Monthly (`type=monthly&year=...&month=...`)
- Yearly (`type=yearly&year=...`)
- All time (`type=all`)

Ranking is based on summed `carbon_offset`.

---

## 9. Driver Authentication and Password Reset

```mermaid
sequenceDiagram
    participant D as Driver
    participant CE as Collector Frontend
    participant API as Backend
    participant DB as PostgreSQL
    participant T as Twilio

    D->>CE: Request password reset
    CE->>API: POST /api/driver/forgot-password {phone}
    API->>DB: Find driver by phone
    API->>DB: Store reset token + expiry
    API->>T: Send SMS with reset link
    T-->>D: SMS

    D->>CE: Open reset link
    CE->>API: POST /api/driver/reset-password?token=... {newPassword}
    API->>DB: Validate token and expiry
    API->>DB: Update password hash
    API-->>CE: Success
```

### Notes

- The API always returns a generic response to avoid revealing whether a phone number exists.
- Reset tokens are 32 random bytes, hex-encoded, valid for one hour.
- Trial Twilio accounts can only send to verified numbers.

---

## 10. Moderation Flow

```mermaid
flowchart TD
    A[Moderator opens dashboard] --> B{What needs attention?}
    B -->|Listings| C[Review and delete policy violations]
    B -->|Users| D[Suspend or reinstate users]
    B -->|Recyclers| E[Review documents and approve]
    B -->|Drivers| F[Create, deactivate, or reactivate]
    B -->|Unassigned pickups| G[Retry dispatch or assign manually]
    C --> H[Action recorded in DB]
    D --> H
    E --> H
    F --> H
    G --> H
```

### Suspension

Suspended users:

- Cannot access protected endpoints that use `blockSuspended`.
- See a suspension message in the UI.
- Can be reinstated by a moderator or admin.

### Manual dispatch

1. Moderator opens the unassigned listing.
2. Backend lists available drivers near the listing.
3. Moderator selects a driver.
4. Backend assigns the driver and moves the delivery to `heading_to_pickup`.

---

## 11. Admin Flow

Admins can do everything moderators can do, plus:

- Create moderator accounts.
- Create and manage waste categories.

Admin-only UI routes:

- `/moderator/dashboard/moderators`
- `/moderator/create`
- `/moderator/dashboard/categories`

Server-side enforcement is handled by `adminOnly`.

---

## 12. Cross-App Navigation

| From | To | Mechanism |
|------|----|-----------|
| User frontend | Driver public profile | `/collector/profile/:id` |
| User frontend | Delivery tracking | `/delivery/:deliveryId` |
| Collector frontend | User frontend delivery page | `VITE_USER_FRONTEND_URL/delivery/:deliveryId` |
| Push notification | Delivery or listing page | `data.url` in the FCM payload |

---

## 13. Related Documents

- [ARCHITECTURE.md](../ARCHITECTURE.md)
- [API_REFERENCE.md](../API_REFERENCE.md)
- [docs/DATABASE.md](./DATABASE.md)
- [SETUP.md](../SETUP.md)
