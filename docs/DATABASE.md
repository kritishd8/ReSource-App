# Database Reference

ReSource uses PostgreSQL with Prisma ORM. The schema lives in [`ReSource-Backend/prisma/schema.prisma`](../ReSource-Backend/prisma/schema.prisma).

---

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ WasteListing : creates
    User ||--o| Recycler : owns
    User ||--o{ Notification : receives
    User ||--o{ PushToken : registers
    User ||--o{ ImpactRecord : seller

    Recycler ||--o{ PickupRequest : requests
    Recycler ||--o{ ImpactRecord : recycler

    WasteCategory ||--o{ WasteListing : classifies
    WasteCategory ||--o{ ImpactRecord : classifies

    WasteListing ||--o{ WasteListingImage : has
    WasteListing ||--o{ PickupRequest : booked

    PickupRequest ||--o| Delivery : produces
    PickupRequest ||--o| Transaction : produces

    Driver ||--o{ Delivery : fulfils
    Driver ||--o{ PushToken : registers

    Transaction ||--o| ImpactRecord : creates
```

---

## Enumerations

### `Role`

| Value | Description |
|-------|-------------|
| `user` | Household or business seller |
| `recycler` | Verified recycling organisation |
| `moderator` | Moderation and verification privileges |
| `admin` | Full administrative privileges |

### `ListingStatus`

| Value | Description |
|-------|-------------|
| `active` | Available to book |
| `pending` | Booked; pickup in progress |
| `completed` | Delivered and closed |

### `PickupStatus`

| Value | Description |
|-------|-------------|
| `requested` | Created but not yet dispatched |
| `searching` | Driver offers in progress |
| `accepted` | Driver assigned |
| `completed` | Delivered |
| `cancelled` | No driver accepted or cancelled |

### `DeliveryStatus`

| Value | Description |
|-------|-------------|
| `heading_to_pickup` | Driver assigned and en route to seller |
| `picked_up` | Waste collected from seller |
| `delivered` | Delivered to recycler |
| `cancelled` | Delivery cancelled |

### `PaymentStatus`

| Value | Description |
|-------|-------------|
| `pending` | Not yet settled |
| `paid` | Marked settled on delivery |

### `VehicleType`

| Value | Capacity used by dispatch |
|-------|---------------------------|
| `cycle` | 50 kg |
| `bike` | 100 kg |
| `scooter` | 150 kg |
| `van` | 250 kg |

---

## Models

### `User`

| Field | Type | Notes |
|-------|------|-------|
| `user_id` | `Int` | Primary key |
| `name` | `String` | |
| `email` | `String` | Unique |
| `password_hash` | `String` | bcrypt hash |
| `phone` | `String?` | |
| `address` | `String?` | |
| `role` | `Role` | |
| `created_at` | `DateTime` | Defaults to now |
| `profile_image` | `String?` | Cloudinary URL |
| `bio` | `String?` | |
| `email_verified` | `Boolean` | Defaults to false |
| `email_verification_token` | `String?` | |
| `email_verification_expiry` | `DateTime?` | |
| `password_reset_token` | `String?` | |
| `password_reset_expiry` | `DateTime?` | |
| `is_suspended` | `Boolean` | Defaults to false |
| `suspended_at` | `DateTime?` | |
| `suspended_by` | `Int?` | Moderator/admin user ID |
| `suspension_reason` | `String?` | |

### `Recycler`

| Field | Type | Notes |
|-------|------|-------|
| `recycler_id` | `Int` | Primary key |
| `user_id` | `Int` | Unique, FK to `User` |
| `org_name` | `String` | |
| `accepted_categories` | `String?` | JSON string |
| `established_date` | `DateTime` | |
| `website` | `String?` | |
| `contact_email` | `String` | |
| `contact_phone` | `String?` | |
| `verified_status` | `Boolean` | Defaults to false |
| `document_path` | `String?` | JSON array of uploaded documents |

### `Driver`

| Field | Type | Notes |
|-------|------|-------|
| `driver_id` | `Int` | Primary key |
| `name` | `String` | |
| `phone` | `String` | Unique |
| `password_hash` | `String` | bcrypt hash |
| `bio` | `String?` | |
| `photo` | `String?` | Cloudinary URL |
| `location` | `String` | JSON `{"name","lat","lon"}` |
| `status` | `String` | `idle` or `busy` |
| `vehicle_type` | `VehicleType` | |
| `vehicle_name` | `String?` | |
| `vehicle_number` | `String?` | |
| `active` | `Boolean` | Defaults to true |
| `created_by` | `Int?` | Moderator/admin user ID |
| `password_reset_token` | `String?` | |
| `password_reset_expiry` | `DateTime?` | |
| `created_at` | `DateTime` | |
| `updated_at` | `DateTime` | Auto-updated |

### `WasteCategory`

| Field | Type | Notes |
|-------|------|-------|
| `category_id` | `Int` | Primary key |
| `category_name` | `String` | Used as the emission-factor key |
| `description` | `String?` | |
| `unit` | `String` | Default unit |

### `WasteListing`

| Field | Type | Notes |
|-------|------|-------|
| `listing_id` | `Int` | Primary key |
| `user_id` | `Int` | FK to `User` |
| `category_id` | `Int` | FK to `WasteCategory` |
| `buyer_id` | `Int?` | User ID of the recycler who booked it |
| `title` | `String` | |
| `description` | `String?` | |
| `quantity` | `Decimal` | |
| `unit` | `String` | |
| `price` | `Decimal?` | Optional asking price |
| `delivery_charge` | `Decimal` | Defaults to 0 |
| `delivery_distance_km` | `Decimal` | Defaults to 0 |
| `pickup_location` | `String` | JSON string |
| `pickup_times` | `String` | Free text or JSON |
| `status` | `ListingStatus` | Defaults to `active` |
| `created_at` | `DateTime` | |

### `WasteListingImage`

| Field | Type | Notes |
|-------|------|-------|
| `image_id` | `Int` | Primary key |
| `listing_id` | `Int` | FK to `WasteListing` |
| `image_url` | `String` | Cloudinary URL |
| `created_at` | `DateTime` | |

### `PickupRequest`

| Field | Type | Notes |
|-------|------|-------|
| `pickup_id` | `Int` | Primary key |
| `listing_id` | `Int` | FK to `WasteListing` |
| `recycler_id` | `Int` | FK to `Recycler` |
| `pickup_status` | `PickupStatus` | Defaults to `searching` |
| `completion_time` | `DateTime?` | |

### `Delivery`

| Field | Type | Notes |
|-------|------|-------|
| `delivery_id` | `Int` | Primary key |
| `pickup_id` | `Int` | Unique, FK to `PickupRequest` |
| `driver_id` | `Int?` | FK to `Driver` |
| `status` | `DeliveryStatus` | Defaults to `heading_to_pickup` |
| `picked_up_at` | `DateTime?` | |
| `delivered_at` | `DateTime?` | |
| `created_at` | `DateTime` | |
| `updated_at` | `DateTime` | Auto-updated |

### `Transaction`

| Field | Type | Notes |
|-------|------|-------|
| `transaction_id` | `Int` | Primary key |
| `pickup_id` | `Int` | Unique, FK to `PickupRequest` |
| `price` | `Decimal?` | Listing price |
| `delivery_charge` | `Decimal?` | |
| `total_amount` | `Decimal?` | Price + delivery charge |
| `payment_status` | `PaymentStatus` | Defaults to pending |
| `completed_at` | `DateTime?` | |

### `ImpactRecord`

| Field | Type | Notes |
|-------|------|-------|
| `impact_id` | `Int` | Primary key |
| `transaction_id` | `Int` | Unique, FK to `Transaction` |
| `user_id` | `Int` | Seller |
| `recycler_id` | `Int` | Recycler |
| `category_id` | `Int` | Category |
| `weight` | `Decimal` | Kilograms |
| `carbon_offset` | `Decimal` | Estimated kg CO₂e |
| `record_date` | `DateTime` | Defaults to now |

### `Notification`

| Field | Type | Notes |
|-------|------|-------|
| `notification_id` | `Int` | Primary key |
| `user_id` | `Int` | FK to `User` |
| `title` | `String` | |
| `message` | `String` | |
| `read` | `Boolean` | Defaults to false |
| `created_at` | `DateTime` | |

### `PushToken`

| Field | Type | Notes |
|-------|------|-------|
| `token_id` | `Int` | Primary key |
| `user_id` | `Int?` | FK to `User` |
| `driver_id` | `Int?` | FK to `Driver` |
| `token` | `String` | Unique Firebase token |
| `device` | `String?` | |
| `created_at` | `DateTime` | |

A push token belongs to either a user or a driver, never both.

---

## Relationships Summary

| Relationship | Cardinality |
|--------------|-------------|
| `User` → `WasteListing` | One-to-many |
| `User` → `Recycler` | One-to-one (optional) |
| `User` → `ImpactRecord` (seller) | One-to-many |
| `Recycler` → `PickupRequest` | One-to-many |
| `Recycler` → `ImpactRecord` | One-to-many |
| `WasteCategory` → `WasteListing` | One-to-many |
| `WasteListing` → `WasteListingImage` | One-to-many |
| `WasteListing` → `PickupRequest` | One-to-many |
| `PickupRequest` → `Delivery` | One-to-one |
| `PickupRequest` → `Transaction` | One-to-one |
| `Driver` → `Delivery` | One-to-many |
| `Transaction` → `ImpactRecord` | One-to-one |

---

## Migrations

| Migration | Purpose |
|-----------|---------|
| `000_baseline` | Initial schema |
| `20260211140607_searching_default_picup` | Default pickup status |
| `20260309134207_add_push_tokens` | Push token table |
| `20260520120000_simplify_delivery_status` | Simplified delivery statuses |
| `20260521120000_add_delivery_fee` | Delivery charge fields |
| `20260524080803_add_delivery_pricing` | Pricing fields |
| `20260524081233_delivery_charge_weight_only_defaults` | Weight-only pricing defaults |

Run migrations:

```bash
# Development
npx prisma migrate dev

# Production
npx prisma migrate deploy
```

---

## Seed Data

`prisma/seed.js` creates three sample drivers:

| Name | Phone | Vehicle |
|------|-------|---------|
| Ram Driver | 9800000001 | Bike |
| Shyam Driver | 9800000002 | Van |
| Hari Driver | 9800000003 | Scooter |

All three use the development password `Driver@123`. This is sample data only — change the password or delete these accounts before production use.

The seed uses `upsert` on the phone number, so it is safe to run more than once. It does not create users, categories, or admins.

---

## Indexing Recommendations

The schema does not declare explicit indexes beyond unique constraints. For production-scale data, consider:

```prisma
@@index([status])
@@index([category_id])
@@index([user_id])
@@index([created_at])
```

on `WasteListing`, plus:

- `PickupRequest(listing_id)`
- `PickupRequest(recycler_id)`
- `Delivery(driver_id)`
- `Delivery(status)`
- `ImpactRecord(user_id, record_date)`
- `ImpactRecord(recycler_id, record_date)`
- `PushToken(user_id)` and `PushToken(driver_id)`

---

## Data Retention

The schema does not implement soft deletes or retention policies. Before production use, decide:

- How long to keep completed listings and transactions
- Whether to anonymise users on deletion
- How long to retain uploaded documents
- How to handle impact records when a user or recycler is removed

---

## Related Documents

- [ARCHITECTURE.md](../ARCHITECTURE.md)
- [API_REFERENCE.md](../API_REFERENCE.md)
- [docs/FLOWS.md](./FLOWS.md)
