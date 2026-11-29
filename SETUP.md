# Setup Guide

This guide takes you from a fresh clone to all three applications running locally.

---

## 1. Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Node.js | 18+ | 20 LTS recommended |
| npm | 9+ | Comes with Node.js |
| PostgreSQL | 14+ | Local install or hosted (Neon, Supabase, Railway) |
| Git | Any recent | |
| Firebase project | Optional | Required only for push notifications |
| Cloudinary account | Optional | Required only for image/document uploads |
| Resend account | Optional | Required only for email |
| Twilio account | Optional | Required only for driver SMS reset |

---

## 2. Clone the Repository

```bash
git clone https://github.com/<your-username>/ReSource.git
cd ReSource
```

---

## 3. Install Dependencies

```bash
cd ReSource-Backend
npm install

cd ../ReSource-Frontend
npm install

cd ../ReSource-Collector-Frontend
npm install
```

---

## 4. Backend Setup

### 4.1 Create the environment file

```bash
cd ReSource-Backend
cp .env.example .env
```

Edit `.env` and fill in your own values. A minimal local configuration looks like:

```env
NODE_ENV=development
PORT=5000

DATABASE_URL="postgresql://postgres:postgres@localhost:5432/resource?schema=public"
JWT_SECRET="generate-a-long-random-string"

BACKEND_URL="http://localhost:5000"
FRONTEND_URL="http://localhost:5173"
COLLECTOR_FRONTEND_URL="http://localhost:5174"

CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"

RESEND_API_KEY="re_your_key"
RESEND_FROM_EMAIL="ReSource <no-reply@example.com>"

TWILIO_ACCOUNT_SID="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
TWILIO_AUTH_TOKEN="your-token"
TWILIO_PHONE_NUMBER="+15550000000"

FIREBASE_SERVICE_ACCOUNT_PATH="./config/serviceAccountKey.json"
```

Generate a strong JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> **Never commit `.env`.** It is already listed in `.gitignore`.

### 4.2 Create the database

Using `psql`:

```bash
createdb resource
```

Or with a hosted provider, copy the connection string into `DATABASE_URL`.

### 4.3 Run migrations

```bash
npx prisma generate
npx prisma migrate dev
```

The first migration creates the full schema. The generated Prisma client is written to `generated/prisma/` and is gitignored.

### 4.4 Optional seed data

```bash
npx prisma db seed
```

The seed creates three sample drivers (phones `9800000001`–`9800000003`) with the development password `Driver@123`. It does not create users, categories, or admins. Create categories through the admin dashboard or directly in the database before creating listings.

### 4.5 Start the backend

```bash
npm run dev
```

The API starts at `http://localhost:5000`. Check it with:

```bash
curl http://localhost:5000/
```

Expected response:

```text
ReSource backend is running
```

---

## 5. Firebase Setup (Push Notifications)

Push notifications are optional. The API and both frontends run without them, but no notifications will be delivered.

### 5.1 Create a Firebase project

1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Create a project.
3. Add a **Web app** to the project.
4. Copy the web app configuration values.

### 5.2 Backend service account

1. In Firebase Console, open **Project settings → Service accounts**.
2. Click **Generate new private key**.
3. Save the JSON file as `ReSource-Backend/config/serviceAccountKey.json`.

`config/serviceAccountKey.json` is gitignored and must never be committed.

Alternatively, set the full JSON in `FIREBASE_SERVICE_ACCOUNT_JSON` for platforms where file uploads are inconvenient.

### 5.3 Frontend Firebase configuration

Add the web app values to both frontend `.env` files:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_VAPID_KEY=...
```

Generate the VAPID key in **Firebase Console → Cloud Messaging → Web Push certificates**.

### 5.4 Service worker configuration

The background notification service worker needs the same Firebase web configuration in a static file.

```bash
cd ReSource-Frontend
cp public/firebase-config.example.js public/firebase-config.js

cd ../ReSource-Collector-Frontend
cp public/firebase-config.example.js public/firebase-config.js
```

Edit both `public/firebase-config.js` files and fill in the same values.

`public/firebase-config.js` is gitignored. If it is missing, push notifications are disabled but the app still runs.

### 5.5 Production requirements

- Push notifications require HTTPS.
- The Firebase Web API key should be restricted to your domains in Google Cloud Console.
- Keep the service-account key server-side only.

---

## 6. Cloudinary Setup

1. Create a [Cloudinary](https://cloudinary.com/) account.
2. Open the dashboard and copy:
   - Cloud name
   - API key
   - API secret
3. Add them to `ReSource-Backend/.env`.

Uploads use Multer memory storage and are streamed to Cloudinary. No local `uploads/` directory is required for normal operation, although the backend serves `/uploads` for legacy files.

---

## 7. Resend Setup

1. Create a [Resend](https://resend.com/) account.
2. Verify your sending domain.
3. Create an API key.
4. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in the backend `.env`.

For local testing without a verified domain, Resend's onboarding sender may work for limited recipients. Check Resend's current policy.

---

## 8. Twilio Setup (Driver SMS)

1. Create a [Twilio](https://www.twilio.com/) account.
2. Buy or provision an SMS-capable phone number.
3. Copy the Account SID and Auth Token.
4. Set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_PHONE_NUMBER`.

Driver password reset sends an SMS to the driver's registered phone number. Trial accounts may only send to verified numbers.

---

## 9. User Frontend Setup

```bash
cd ReSource-Frontend
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_BACKEND_URI=http://localhost:5000
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_VAPID_KEY=...
```

Start it:

```bash
npm run dev
```

The user app runs at `http://localhost:5173`.

---

## 10. Collector Frontend Setup

```bash
cd ReSource-Collector-Frontend
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_BACKEND_URI=http://localhost:5000
VITE_USER_FRONTEND_URL=http://localhost:5173
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_VAPID_KEY=...
```

Start it:

```bash
npm run dev
```

The collector app runs at `http://localhost:5174`.

---

## 11. Run Everything

Use three terminals:

| Terminal | Directory | Command | URL |
|----------|-----------|---------|-----|
| 1 | `ReSource-Backend` | `npm run dev` | http://localhost:5000 |
| 2 | `ReSource-Frontend` | `npm run dev` | http://localhost:5173 |
| 3 | `ReSource-Collector-Frontend` | `npm run dev` | http://localhost:5174 |

---

## 12. First-Run Checklist

1. Backend health check returns `ReSource backend is running`.
2. User frontend loads at port 5173.
3. Collector frontend loads at port 5174.
4. Register a user and verify the email (or inspect the database if email is not configured).
5. Log in as an admin or create one directly in the database if needed.
6. Create at least one waste category.
7. Create a listing as a user.
8. Register a recycler and complete onboarding.
9. Approve the recycler as a moderator/admin.
10. Register or create a driver.
11. Request a pickup as the recycler.
12. Accept the offer in the collector app.
13. Move the delivery through `picked_up` and `delivered`.
14. Confirm the impact record was created.

### Creating an admin manually

If no admin exists, update a user's role in PostgreSQL:

```sql
UPDATE "User" SET role = 'admin' WHERE email = 'you@example.com';
```

Then log out and log back in.

---

## 13. Troubleshooting

### Prisma client not found

```bash
cd ReSource-Backend
npx prisma generate
```

### Database connection refused

- Confirm PostgreSQL is running.
- Confirm the host, port, username, password, and database name in `DATABASE_URL`.
- Test the connection:

```bash
psql "postgresql://postgres:postgres@localhost:5432/resource"
```

### Port already in use

- Backend: change `PORT` in `ReSource-Backend/.env`.
- User frontend: change `server.port` in `ReSource-Frontend/vite.config.js`.
- Collector frontend: change `server.port` in `ReSource-Collector-Frontend/vite.config.js`.

If you change the backend port, update `VITE_API_BASE_URL` and `VITE_BACKEND_URI` in both frontends.

### CORS errors

Add your frontend origins to `CORS_ORIGINS` in the backend `.env`, or set `FRONTEND_URL` and `COLLECTOR_FRONTEND_URL`.

Example:

```env
CORS_ORIGINS="http://localhost:5173,http://localhost:5174"
```

### Cookies are not being set

- In development, use `http://localhost`, not a custom hostname.
- Ensure the frontend uses `withCredentials: true`.
- In production, both frontend and backend must use HTTPS.

### File uploads fail

- Verify all three `CLOUDINARY_*` values.
- Check the Cloudinary dashboard for upload errors.
- Ensure uploaded files are images/documents within the allowed size limits.

### Push notifications do not arrive

- Push requires HTTPS in production.
- Confirm `VITE_FIREBASE_*` and `VITE_FIREBASE_VAPID_KEY` are set in the frontend.
- Confirm `public/firebase-config.js` exists in both frontends.
- Confirm the backend service account is valid.
- Check browser notification permissions.
- Check the browser console for Firebase errors.

### Driver forgot-password SMS fails

- Confirm all three `TWILIO_*` values.
- On trial accounts, verify the destination number in Twilio.
- Check Twilio's error log for delivery failures.

### Emails do not send

- Confirm `RESEND_API_KEY` and `RESEND_FROM_EMAIL`.
- Confirm the sender domain is verified in Resend.
- Check the backend console for the Resend error response.

### Reset the database

```bash
cd ReSource-Backend
npx prisma migrate reset
```

This drops and recreates the schema, then runs the seed.

---

## 14. Related Documents

- [README.md](./README.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [API_REFERENCE.md](./API_REFERENCE.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [SECURITY.md](./SECURITY.md)
