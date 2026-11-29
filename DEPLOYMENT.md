# Deployment Guide

This guide describes a practical production deployment for ReSource.

---

## 1. Recommended Topology

```text
┌─────────────────────────┐        ┌─────────────────────────┐
│ Vercel / Netlify        │        │ Vercel / Netlify        │
│ User frontend           │        │ Collector frontend      │
└────────────┬────────────┘        └────────────┬────────────┘
             │                                  │
             └──────────────┬───────────────────┘
                            ▼
             ┌──────────────────────────────┐
             │ Render / Railway / Fly / VPS │
             │ ReSource-Backend             │
             │ Express + Socket.IO          │
             └──────────────┬───────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
  PostgreSQL           Cloudinary          Firebase
  (Neon/Supabase)      (uploads)           (push)
```

Recommended providers:

| Component | Suggested provider |
|-----------|--------------------|
| User frontend | Vercel |
| Collector frontend | Vercel |
| Backend | Render, Railway, Fly.io, or a VPS |
| Database | Neon, Supabase, Railway, or managed PostgreSQL |
| Uploads | Cloudinary |
| Push | Firebase Cloud Messaging |
| Email | Resend |
| SMS | Twilio |

> Serverless functions are not recommended for the backend because Socket.IO requires long-lived connections.

---

## 2. Frontend Deployment

### 2.1 Build settings

For both frontends:

| Setting | Value |
|---------|-------|
| Framework | Vite |
| Install command | `npm install` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node version | 20 |

### 2.2 Environment variables

**User frontend**

```env
VITE_API_BASE_URL=https://your-backend.example.com/api
VITE_BACKEND_URI=https://your-backend.example.com

VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_VAPID_KEY=...
```

**Collector frontend**

```env
VITE_API_BASE_URL=https://your-backend.example.com/api
VITE_BACKEND_URI=https://your-backend.example.com
VITE_USER_FRONTEND_URL=https://your-user-frontend.example.com

VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_VAPID_KEY=...
```

### 2.3 Firebase service worker config

The `public/firebase-config.js` file is gitignored. Create it in the build environment before running `npm run build`, or commit a build-specific copy through your deployment platform's secret/file mechanism.

If your platform does not support pre-build file creation, add a small build step:

```json
{
  "scripts": {
    "build": "node scripts/write-firebase-config.js && vite build"
  }
}
```

The generated file must set `self.FIREBASE_CONFIG`.

### 2.4 SPA routing

Both frontends use client-side routing. Configure a rewrite so all paths serve `index.html`.

**Vercel** (`vercel.json`):

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### 2.5 PWA notes

- Service workers require HTTPS.
- `vite-plugin-pwa` generates the service worker during `npm run build`.
- `dev-dist/` is generated during development and is gitignored.

---

## 3. Backend Deployment

### 3.1 Build and start commands

| Setting | Value |
|---------|-------|
| Runtime | Node.js 20 |
| Install command | `npm install` |
| Build command | `npx prisma generate` |
| Start command | `node index.js` |
| Health check | `GET /` |

If your platform runs migrations automatically, use:

```bash
npx prisma migrate deploy && node index.js
```

For production it is usually safer to run migrations as a separate release step.

### 3.2 Environment variables

```env
NODE_ENV=production
PORT=5000

DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
JWT_SECRET="a-long-random-production-secret"

BACKEND_URL="https://your-backend.example.com"
FRONTEND_URL="https://your-user-frontend.example.com"
COLLECTOR_FRONTEND_URL="https://your-collector-frontend.example.com"
CORS_ORIGINS="https://your-user-frontend.example.com,https://your-collector-frontend.example.com"

CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."

RESEND_API_KEY="re_..."
RESEND_FROM_EMAIL="ReSource <no-reply@your-domain.example>"

TWILIO_ACCOUNT_SID="AC..."
TWILIO_AUTH_TOKEN="..."
TWILIO_PHONE_NUMBER="+..."

# Choose one:
FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
# or
FIREBASE_SERVICE_ACCOUNT_PATH="/etc/secrets/serviceAccountKey.json"
```

### 3.3 Firebase service account on PaaS

Most PaaS providers do not allow committing a JSON key file. Use one of these approaches:

1. **Secret file**: upload the JSON as a secret file and set `FIREBASE_SERVICE_ACCOUNT_PATH` to its absolute path.
2. **Environment variable**: paste the entire JSON into `FIREBASE_SERVICE_ACCOUNT_JSON`.

Never put the key in the repository.

### 3.4 CORS

The backend allows:

- `http://localhost:5173`
- `http://localhost:5174`
- `FRONTEND_URL`
- `COLLECTOR_FRONTEND_URL`
- Anything in `CORS_ORIGINS` (comma-separated)

Set the production URLs explicitly. Do not use `*` with credentials.

### 3.5 Cookies in production

Production cookies use:

```js
{
  httpOnly: true,
  secure: true,
  sameSite: "none",
  partitioned: true
}
```

This requires HTTPS on both the frontend and backend. If cookies are not persisting, check:

- Both apps are served over HTTPS.
- The frontend sends `withCredentials: true`.
- The backend CORS origin exactly matches the frontend origin.
- No proxy strips the `Set-Cookie` header.

### 3.6 WebSocket support

- Ensure your provider supports WebSockets.
- Socket.IO falls back to long-polling if WebSockets are blocked, but long-polling needs sticky sessions when scaled.
- For multiple backend instances, add the Socket.IO Redis adapter and move active offers to Redis.

### 3.7 Process management on a VPS

```bash
npm install -g pm2

cd /var/www/ReSource/ReSource-Backend
npm install
npx prisma generate
npx prisma migrate deploy

pm2 start index.js --name resource-backend
pm2 save
pm2 startup
```

Use a reverse proxy such as Nginx or Caddy for TLS.

Example Nginx location:

```nginx
location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

---

## 4. Database Deployment

### 4.1 Create the database

Use Neon, Supabase, Railway, or any managed PostgreSQL instance.

Copy the pooled connection string into `DATABASE_URL`. Include SSL parameters if required by the provider.

### 4.2 Run migrations

Development:

```bash
npx prisma migrate dev --name <migration-name>
```

Production:

```bash
npx prisma migrate deploy
```

Always test migrations against a staging database first.

### 4.3 Seeding

```bash
npx prisma db seed
```

The seed is optional and creates sample drivers only. Do not run it blindly in production.

### 4.4 Backups

- Enable automated backups on your database provider.
- Test a restore before launch.
- Keep at least one manual backup before major migrations.

---

## 5. Post-Deployment Checklist

### Backend

- [ ] `GET /` returns the health message.
- [ ] `DATABASE_URL` points to the production database.
- [ ] `npx prisma migrate deploy` has run.
- [ ] `JWT_SECRET` is long, random, and unique to production.
- [ ] CORS origins match the deployed frontends exactly.
- [ ] Cookies are set with `Secure`, `SameSite=None`, and `HttpOnly`.
- [ ] Cloudinary uploads work.
- [ ] Resend emails send from a verified domain.
- [ ] Twilio SMS sends to a verified number.
- [ ] Firebase push notifications arrive.
- [ ] Socket.IO connects from the collector frontend.
- [ ] Logs do not contain tokens, passwords, or personal data.

### Frontends

- [ ] `VITE_API_BASE_URL` and `VITE_BACKEND_URI` point to the production backend.
- [ ] SPA rewrite serves `index.html` for deep links.
- [ ] `public/firebase-config.js` exists in the deployed build.
- [ ] PWA installs and the service worker registers.
- [ ] Login, listing creation, and pickup flows work end to end.

### Security

- [ ] No `.env` file is present in the deployed artifact.
- [ ] No service-account JSON is committed.
- [ ] Firebase Web API key is restricted to your domains.
- [ ] Test/debug routes are removed or protected.
- [ ] Rate limiting is added to auth endpoints.
- [ ] Database backups are enabled.

---

## 6. Secret Rotation

Rotate credentials immediately if a secret is ever exposed. See [SECURITY.md](./SECURITY.md) for the full checklist.

General process:

1. Create a new credential in the provider dashboard.
2. Update the production environment variable.
3. Redeploy the backend.
4. Verify the integration.
5. Revoke the old credential.
6. Invalidate sessions if `JWT_SECRET` changed.

---

## 7. Monitoring and Operations

- Add uptime monitoring for the backend health endpoint.
- Monitor database connections and slow queries.
- Monitor Cloudinary, Resend, Twilio, and Firebase error rates.
- Use structured logging (for example Pino) instead of raw `console.log`.
- Set up alerts for repeated 5xx responses.
- Track Socket.IO connection counts.

---

## 8. Scaling Notes

| Concern | Recommendation |
|---------|----------------|
| Multiple backend instances | Add Socket.IO Redis adapter and shared offer storage |
| Large listing volume | Add indexes and move to cursor pagination |
| Email/SMS latency | Move sends to a background job queue |
| Image traffic | Keep using Cloudinary with transformations |
| Read-heavy impact queries | Cache leaderboards or add materialised views |
| Database connections | Use a pooler (Neon pooler, PgBouncer) |

---

## 9. Related Documents

- [README.md](./README.md)
- [SETUP.md](./SETUP.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [SECURITY.md](./SECURITY.md)
- [API_REFERENCE.md](./API_REFERENCE.md)
