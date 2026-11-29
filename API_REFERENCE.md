# API Reference

Base URL:

```text
http://localhost:5000/api
```

Production example:

```text
https://your-backend.example.com/api
```

All endpoints return JSON unless stated otherwise.

---

## Authentication

Protected endpoints accept authentication in one of two ways:

1. **HttpOnly cookie** (preferred): `user_token` or `driver_token` is sent automatically when the client uses `withCredentials: true`.
2. **Bearer token**: `Authorization: Bearer <jwt>`.

There are two independent authentication systems:

| System | Cookie | Token payload | Used by |
|--------|--------|---------------|---------|
| User auth | `user_token` | `user_id`, `role` | Users, recyclers, moderators, admins |
| Driver auth | `driver_token` | `driver_id` | Drivers |

Role checks are enforced by middleware. A valid token with the wrong role receives `403 Forbidden`.

### Cookie behaviour

In production:

- `HttpOnly: true`
- `Secure: true`
- `SameSite: None`
- `Partitioned: true` where supported

In development:

- `HttpOnly: true`
- `Secure: false`
- `SameSite: Lax`

---

## Standard Responses

### Success

Most endpoints return the resource directly or a small message object:

```json
{
  "message": "Pickup accepted"
}
```

### Validation error

```json
{
  "errors": [
    {
      "msg": "Password must be at least 8 characters",
      "path": "password"
    }
  ]
}
```

### Business or auth error

```json
{
  "message": "Listing already booked"
}
```

### HTTP status codes

| Code | Meaning |
|------|---------|
| `200` | Success |
| `201` | Created |
| `400` | Validation or bad request |
| `401` | Not authenticated / invalid credentials |
| `403` | Authenticated but not allowed |
| `404` | Resource not found |
| `409` | Conflict (already booked, already accepted) |
| `500` | Internal server error |

---

## Pagination

Paginated list endpoints return:

```json
{
  "listings": [],
  "pagination": {
    "page": 1,
    "totalPages": 5,
    "totalCount": 58,
    "hasNext": true,
    "hasPrev": false
  }
}
```

The exact array key depends on the endpoint (`listings`, `records`, `deliveries`, etc.). Default page size is 12 unless stated otherwise.

---

## Auth Routes — `/api/auth`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/register` | No | Register a user or recycler |
| `POST` | `/login` | No | Log in |
| `GET` | `/verify-email` | No | Verify email using `?token=` |
| `POST` | `/resend-verification` | No | Resend verification email |
| `POST` | `/logout` | No | Clear auth cookie |
| `GET` | `/me` | User | Get current user |
| `PUT` | `/change-password` | User | Change password |
| `POST` | `/forgot-password` | No | Request password reset email |
| `POST` | `/reset-password` | No | Reset password using `?token=` |
| `GET` | `/clear-cookie` | User | Force-clear old cookie variants |

### `POST /register`

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "StrongP@ss1",
  "phone": "+9779800000000",
  "address": "Kathmandu",
  "role": "user"
}
```

`role` may be `user` or `recycler` (default `user`). Moderator and admin accounts are created by an admin.

**Response `201`**

```json
{
  "message": "Registration successful. Please verify your email."
}
```

A `user_token` cookie is set.

### `POST /login`

```json
{
  "email": "john@example.com",
  "password": "StrongP@ss1",
  "remember": true
}
```

`remember` extends the cookie lifetime from 1 day to 30 days.

**Response `200`**

```json
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### `GET /verify-email?token=...`

Redirects to the frontend:

- `/dashboard?verified=true` on success
- `/login?verified=expired` for an expired token
- `/login?verified=invalid` for an invalid token

### `POST /forgot-password`

```json
{
  "email": "john@example.com"
}
```

Always returns a generic message to avoid revealing whether the email exists.

### `POST /reset-password?token=...`

```json
{
  "newPassword": "NewStrongP@ss1"
}
```

---

## Profile Routes — `/api/profile`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/` | User | Get own profile |
| `GET` | `/:id` | No | Get any user profile |
| `PUT` | `/` | User | Update own profile |
| `POST` | `/image` | User | Upload profile image (`profile_image`) |
| `GET` | `/recycler-profiles` | User | List recyclers |
| `GET` | `/user-profiles` | User | List users |
| `GET` | `/moderator-profiles` | User | List moderators |
| `GET` | `/recycler/documents/:userId` | User | Get recycler documents |

### `PUT /`

```json
{
  "name": "John Doe",
  "phone": "+9779800000000",
  "address": "Lalitpur",
  "bio": "I recycle household waste."
}
```

Email changes may require re-verification depending on the controller logic.

---

## Listing Routes — `/api/listings`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/` | User | Create a listing (multipart, max 5 images) |
| `GET` | `/me` | User | Get own listings |
| `GET` | `/all` | User | Get all listings |
| `GET` | `/user/:userId` | User | Get listings by user |
| `GET` | `/filter` | User | Search, filter, and sort |
| `GET` | `/bought` | User | Listings bought by current recycler |
| `GET` | `/bought/:userId` | User | Listings bought by a user |
| `GET` | `/:id` | No | Get a listing |
| `PUT` | `/:id` | Owner | Update a listing |
| `DELETE` | `/:id` | Owner | Delete a listing |

### `POST /` — multipart form data

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | text | Yes | Listing title |
| `description` | text | No | Details |
| `category_id` | number | Yes | Existing category |
| `quantity` | number | Yes | Positive number |
| `unit` | text | Yes | `kg`, `g`, `ton`, etc. |
| `price` | number | No | Optional asking price |
| `pickup_location` | text | Yes | JSON string `{"name":"...","lat":...,"lon":...}` |
| `pickup_times` | text | Yes | Free text or JSON |
| `images` | files | No | Up to 5 image files |

**Response `201`**

```json
{
  "message": "Listing created successfully",
  "listing": {
    "listing_id": 42,
    "title": "Clean plastic bottles",
    "status": "active"
  }
}
```

### `GET /filter` — query parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `q` | string | Case-insensitive title search |
| `category_id` | string | Comma-separated category IDs |
| `minPrice` | number | Minimum price |
| `maxPrice` | number | Maximum price |
| `sortPrice` | `asc` / `desc` | Price sorting |
| `status` | `active` / `pending` / `completed` / `all` | Status filter |
| `page` | number | Page number (default `1`) |

**Example**

```text
GET /api/listings/filter?q=plastic&category_id=1,2&minPrice=100&sortPrice=desc&page=1
```

---

## Waste Category Routes — `/api/waste-categories`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/` | No | List categories |
| `POST` | `/` | Admin | Create a category |

### `POST /`

```json
{
  "category_name": "Plastic",
  "description": "Plastic bottles, containers, and packaging",
  "unit": "kg"
}
```

---

## Recycler Routes — `/api/recycler`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/onboarding` | Recycler | Create/update recycler profile with documents |
| `GET` | `/me` | Recycler | Get own recycler profile |
| `PUT` | `/profile` | Recycler | Update recycler profile |

### `POST /onboarding` — multipart form data

| Field | Type | Required |
|-------|------|----------|
| `org_name` | text | Yes |
| `established_date` | date | Yes |
| `contact_email` | email | Yes |
| `contact_phone` | text | No |
| `website` | text | No |
| `accepted_categories` | text/JSON | No |
| `documents` | files | Up to 5 |

Recyclers remain unverified until a moderator or admin approves them.

---

## Pickup Routes — `/api/pickup`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/request/:listingId` | Recycler | Request pickup for a listing |
| `POST` | `/accept/:pickupId` | Driver | Accept a pickup offer |
| `POST` | `/reject/:pickupId` | Driver | Reject a pickup offer |

### `POST /request/:listingId`

**Response `201`**

```json
{
  "message": "Pickup requested successfully",
  "pickup_id": 17,
  "pricing": {
    "subtotal": 500,
    "deliveryCharge": 120,
    "total": 620,
    "distanceKm": 0,
    "weightKg": 10
  }
}
```

### `POST /accept/:pickupId`

**Response `200`**

```json
{
  "message": "Pickup accepted"
}
```

**Errors**

- `409 Already taken` if another driver accepted first.
- `404 Offer not found` if the offer expired or does not exist.

---

## Delivery Routes — `/api/delivery`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/:deliveryId` | User or Driver | Get delivery details |

Access is limited to the seller, the recycler, or the assigned driver.

---

## Driver Routes — `/api/driver`

### Authentication and profile

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/register` | No | Register a driver |
| `POST` | `/login` | No | Driver login |
| `POST` | `/logout` | No | Clear driver cookie |
| `GET` | `/me` | Driver | Get own profile |
| `PUT` | `/me` | Driver | Update own profile |
| `PUT` | `/me/change-password` | Driver | Change password |
| `POST` | `/forgot-password` | No | Send reset SMS |
| `POST` | `/reset-password` | No | Reset password with token |
| `DELETE` | `/me` | Driver | Deactivate account |
| `PUT` | `/me/reactivate` | Driver | Reactivate account |
| `POST` | `/profile/photo` | Driver | Upload profile photo (`profile_image`) |

### Deliveries and earnings

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/deliveries/:deliveryId` | Driver | Get own delivery |
| `GET` | `/deliveries/assigned/:driverId` | Driver | Active deliveries |
| `GET` | `/deliveries/completed/:driverId` | Driver | Completed deliveries |
| `PUT` | `/deliveries/:deliveryId/status` | Driver | Update delivery status |
| `GET` | `/impact-stats/:id` | No | Lifetime impact stats |
| `GET` | `/earnings/weekly` | Driver | Weekly earnings breakdown |
| `GET` | `/all` | No | List drivers |
| `GET` | `/:id` | No | Get driver by ID |

### `POST /register`

```json
{
  "name": "Ram Bahadur",
  "phone": "9800000001",
  "password": "StrongP@ss1",
  "location": "{\"name\":\"Kathmandu\",\"lat\":27.7172,\"lon\":85.3240}",
  "vehicle_type": "bike",
  "vehicle_name": "Honda Shine",
  "vehicle_number": "BA 12 PA 1234"
}
```

`vehicle_type` must be one of `bike`, `cycle`, `scooter`, `van`.

### `PUT /deliveries/:deliveryId/status`

```json
{
  "status": "picked_up"
}
```

Allowed values:

- `heading_to_pickup`
- `picked_up`
- `delivered`
- `cancelled`

Valid transitions:

```text
heading_to_pickup → picked_up → delivered
heading_to_pickup → cancelled
picked_up → cancelled
```

Marking `delivered` is final and triggers impact creation.

### `GET /earnings/weekly`

Returns the current driver's completed deliveries for the week, with delivery charges and totals.

---

## Admin Routes — `/api/admin`

Most routes require a moderator or admin. Creating a moderator requires an admin.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `DELETE` | `/listings/:listing_id` | Moderator/Admin | Remove a listing |
| `PUT` | `/users/:user_id/suspend` | Moderator/Admin | Suspend a user |
| `PUT` | `/users/:user_id/cancel-suspension` | Moderator/Admin | Lift a suspension |
| `POST` | `/moderators` | Admin | Create a moderator |
| `POST` | `/drivers` | Moderator/Admin | Create a driver |
| `PUT` | `/driver/deactivate/:driver_id` | Moderator/Admin | Deactivate a driver |
| `PUT` | `/driver/reactivate/:driver_id` | Moderator/Admin | Reactivate a driver |
| `PUT` | `/recyclers/:recycler_id/approve` | Moderator/Admin | Approve a recycler |
| `GET` | `/unassigned-listings` | Moderator/Admin | Listings with failed dispatch |
| `POST` | `/re-request-pickup/:listingId` | Moderator/Admin | Retry dispatch |
| `GET` | `/nearby-drivers/:listingId` | Moderator/Admin | Available drivers near a listing |
| `POST` | `/assign-driver/:listingId` | Moderator/Admin | Manually assign a driver |

### `PUT /users/:user_id/suspend`

```json
{
  "reason": "Repeated policy violations"
}
```

### `POST /drivers`

```json
{
  "name": "Sita Sharma",
  "phone": "9800000002",
  "password": "StrongP@ss1",
  "location": "{\"name\":\"Pokhara\",\"lat\":28.2096,\"lon\":83.9856}",
  "vehicle_type": "van",
  "vehicle_name": "Tata Ace",
  "vehicle_number": "GA 01 PA 4567"
}
```

### `POST /assign-driver/:listingId`

```json
{
  "driver_id": 3
}
```

---

## Impact Routes — `/api/impact`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/:role/:id/summary` | No | Lifetime summary and monthly rank |
| `GET` | `/:role/:id/categories` | No | Category breakdown |
| `GET` | `/:role/:id/recent` | No | Recent impact records |
| `GET` | `/:role/leaderboard` | No | Leaderboard |
| `GET` | `/:role/:id/rank` | No | Personal rank |

`role` must be `user` or `recycler`.

### `GET /:role/:id/summary`

```json
{
  "totalWeightRecycled": 128.5,
  "totalCarbonOffset": 257.0,
  "totalTransactions": 14,
  "monthlyRank": 3,
  "monthlyCarbonOffset": 42.0
}
```

### `GET /:role/leaderboard?type=monthly&year=2026&month=11`

| Parameter | Values | Description |
|-----------|--------|-------------|
| `type` | `monthly`, `yearly`, `all` | Leaderboard period |
| `year` | number | Required for monthly/yearly |
| `month` | 1–12 | Required for monthly |

---

## Push Notification Routes — `/api/push`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/register` | User or Driver | Register a Firebase device token |

```json
{
  "token": "firebase-device-token",
  "appType": "user"
}
```

`appType` is used to associate the token with the correct app. The backend resolves the owner from the authenticated cookie.

---

## Test Routes — `/api/test`

These exist for development and authorisation checks.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/user-only` | User | Confirms user-role access |
| `GET` | `/admin-only` | Moderator/Admin | Confirms elevated access |

Remove or protect these routes before exposing the API publicly.

---

## Health Check

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/` | No | Returns `ReSource backend is running` |

---

## Socket.IO Events

Connection URL: `VITE_BACKEND_URI` (for example `http://localhost:5000`).

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `joinDriverRoom` | `driverId` | Join `driver_<id>` room |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `pickup_offer` | `pickup_id`, `listing_id`, `pickup_location`, `price`, `recycler_name`, `quantity`, `unit`, `title`, `category_name` | Offer a pickup |
| `pickup_offer_expired` | `pickup_id`, `message` | Offer timed out |

Example:

```js
import { io } from "socket.io-client";

const socket = io(import.meta.env.VITE_BACKEND_URI, {
  withCredentials: true,
});

socket.emit("joinDriverRoom", driver.driver_id);

socket.on("pickup_offer", (offer) => {
  console.log("New offer", offer);
});

socket.on("pickup_offer_expired", ({ pickup_id }) => {
  console.log("Offer expired", pickup_id);
});
```

---

## Enumerations

### `Role`

```text
user | recycler | moderator | admin
```

### `ListingStatus`

```text
active | pending | completed
```

### `PickupStatus`

```text
requested | searching | accepted | completed | cancelled
```

### `DeliveryStatus`

```text
heading_to_pickup | picked_up | delivered | cancelled
```

### `PaymentStatus`

```text
pending | paid
```

### `VehicleType`

```text
bike | cycle | scooter | van
```

---

## Rate Limiting and Abuse Protection

The current implementation does **not** include:

- Rate limiting on login, registration, or password reset
- CAPTCHA
- Account lockout after repeated failures
- Request signing

Add these before exposing the API to untrusted public traffic. See [SECURITY.md](./SECURITY.md).
