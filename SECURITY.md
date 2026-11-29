# Security Policy

## Supported Versions

This is a Final Year Project published for learning and portfolio purposes. Security fixes are applied to the `main` branch only.

| Version | Supported |
|---------|-----------|
| `main` | Yes |
| Older commits / forks | No |

---

## Reporting a Vulnerability

Please **do not open a public issue** for a security vulnerability.

Use GitHub's private vulnerability reporting:

1. Open the repository on GitHub.
2. Go to **Security → Advisories → Report a vulnerability**.
3. Include:
   - A description of the issue
   - Steps to reproduce
   - Affected endpoint or component
   - Potential impact
   - Suggested fix, if known

You can expect an acknowledgement within a few days. This is a student project, so response times may vary.

---

## Secret Management

This repository must never contain:

- `.env` files
- Firebase service-account JSON (`serviceAccountKey.json`)
- Cloudinary API secrets
- Twilio auth tokens
- Resend API keys
- Database passwords or connection strings with credentials
- JWT secrets
- Private keys or certificates
- Personal phone numbers or email addresses used for testing

### What is already protected

- `.env` and `.env.*` are gitignored, except `.env.example`.
- `config/serviceAccountKey.json` is gitignored.
- `public/firebase-config.js` is gitignored.
- `dev-dist/`, `generated/`, `uploads/`, and `*.pem` are gitignored.
- `.env.example` files contain placeholders only.

### What is safe to expose

Firebase **Web App** configuration (`apiKey`, `authDomain`, `projectId`, etc.) is not a server secret. However, it is project-specific and is kept in environment variables so the repository remains reusable. Restrict the Web API key to your own domains in Google Cloud Console.

---

## Publishing a Clean History

> **Critical:** If this project previously lived in a private repository where real secrets were committed, those secrets still exist in the Git history even after the files are deleted.

Deleting a file in a new commit does **not** remove it from history. Anyone can recover it with `git log` or by cloning the repository.

If the old history contains secrets, choose one of these approaches.

### Option A — Create a fresh repository (recommended)

```bash
# From the cleaned working tree
rm -rf .git
git init
git add .
git commit -m "Initial public release"
git branch -M main
git remote add origin https://github.com/<your-username>/ReSource.git
git push -u origin main
```

This creates a single clean commit with no old history.

### Option B — Create an orphan branch

```bash
git checkout --orphan public-release
git add -A
git commit -m "Initial public release"
git branch -M main
git push -u origin main
```

Make sure you do **not** push old branches or tags.

### After publishing

1. Verify the remote repository contains no secrets:

```bash
git log --all --stat
git grep -i "serviceAccountKey\|BEGIN PRIVATE KEY\|CLOUDINARY_API_SECRET\|TWILIO_AUTH_TOKEN\|RESEND_API_KEY"
```

2. Revoke and rotate every credential that was ever committed. See the checklist below.

---

## Credential Rotation Checklist

If any real credential was committed to the old private repository, treat it as compromised.

### Firebase

- [ ] Delete the exposed service-account key in Google Cloud Console → IAM → Service Accounts → Keys.
- [ ] Generate a new service-account key.
- [ ] Store it outside the repository.
- [ ] Restrict the Firebase Web API key to your domains.
- [ ] Review Firebase usage and billing for unexpected activity.

### Cloudinary

- [ ] Regenerate the API key and secret.
- [ ] Update the backend environment variables.
- [ ] Review recent upload/delete activity.

### Twilio

- [ ] Rotate the Auth Token.
- [ ] Review SMS logs and billing for unexpected messages.
- [ ] Consider restricting the account or enabling alerting.

### Resend

- [ ] Revoke the exposed API key.
- [ ] Create a new key with the minimum required permissions.
- [ ] Review recent email activity.

### Email account / app password

- [ ] Revoke the app password.
- [ ] Enable two-factor authentication.
- [ ] Review recent login activity.

### Database

- [ ] Rotate the database password.
- [ ] Update `DATABASE_URL` everywhere.
- [ ] Review connection logs and backups.
- [ ] Confirm the database is not publicly accessible without TLS.

### JWT

- [ ] Generate a new `JWT_SECRET`.
- [ ] Redeploy the backend.
- [ ] Accept that all existing sessions will be invalidated.

---

## Production Security Checklist

### Authentication and sessions

- [ ] Use HTTPS everywhere.
- [ ] Use `HttpOnly`, `Secure`, `SameSite=None` cookies in production.
- [ ] Use a long random `JWT_SECRET`.
- [ ] Add rate limiting to login, registration, and password reset.
- [ ] Add account lockout or CAPTCHA for repeated failures.
- [ ] Invalidate reset tokens after use.
- [ ] Consider refresh-token rotation for long-lived sessions.

### Authorisation

- [ ] Verify every route uses the correct role middleware.
- [ ] Ensure users can only read and modify their own resources.
- [ ] Ensure drivers can only update their own deliveries.
- [ ] Protect or remove `/api/test/*` routes in production.
- [ ] Review admin-only actions for server-side role checks, not just UI hiding.

### Input and uploads

- [ ] Validate all request bodies with `express-validator`.
- [ ] Restrict upload MIME types and file sizes.
- [ ] Sanitise user-generated text before rendering.
- [ ] Use parameterised queries (Prisma does this by default).
- [ ] Validate and normalise phone numbers before sending SMS.

### Data protection

- [ ] Do not log passwords, tokens, or full personal data.
- [ ] Store only the minimum personal data required.
- [ ] Encrypt database backups.
- [ ] Restrict database access by IP or private network where possible.
- [ ] Define a data retention and deletion policy.

### Infrastructure

- [ ] Keep dependencies updated.
- [ ] Run `npm audit` in CI.
- [ ] Use a Web Application Firewall or reverse-proxy rate limits.
- [ ] Configure security headers (Helmet, CSP, HSTS).
- [ ] Enable database backups and test restores.
- [ ] Monitor error logs and authentication failures.
- [ ] Separate development, staging, and production credentials.

---

## Known Security Limitations

This project was built as a Final Year Project and has not undergone a professional security audit.

- No rate limiting or CAPTCHA on authentication endpoints.
- No automated dependency or secret scanning in CI.
- No CSRF token; protection relies on `SameSite` cookies and CORS.
- No account lockout after repeated failed logins.
- No email or phone ownership re-verification on profile changes.
- No audit log for moderator/admin actions.
- In-memory dispatch state is lost on restart.
- Socket.IO driver rooms are joined using a client-supplied driver ID. The socket handshake does not verify the driver JWT, so a malicious client could subscribe to another driver's offers. Authenticate the handshake before exposing this to real users.
- Carbon-offset factors are simplified assumptions, not audited data.
- No payment processing, so no PCI scope — but also no payment fraud controls.
- Test/debug routes exist in the backend.

Address these before using the system with real users or real money.

---

## Dependency and Secret Scanning

Recommended tools:

- `npm audit` for dependency vulnerabilities
- GitHub Dependabot alerts
- GitHub secret scanning and push protection
- `gitleaks` or `trufflehog` before publishing

Example local scan:

```bash
npx gitleaks detect --source . --verbose
```

Enable **Secret scanning** and **Push protection** in the GitHub repository settings.

---

## Related Documents

- [README.md](./README.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [SETUP.md](./SETUP.md)
- [CONTRIBUTING.md](./CONTRIBUTING.md)
