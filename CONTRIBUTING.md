# Contributing to ReSource

Thanks for your interest in improving ReSource. This project was built as a Final Year Project, but contributions, bug reports, and suggestions are welcome.

---

## Before You Start

1. Read [README.md](./README.md) and [SETUP.md](./SETUP.md).
2. Check existing issues and pull requests to avoid duplicate work.
3. For large changes, open an issue first so the approach can be discussed.
4. Never commit secrets, `.env` files, service-account keys, or personal data.

---

## Branch Strategy

| Branch | Purpose |
|--------|---------|
| `main` | Stable, production-ready code |
| `feature/*` | New features, e.g. `feature/payment-gateway` |
| `fix/*` | Bug fixes, e.g. `fix/driver-queue-sort` |
| `chore/*` | Maintenance, dependencies, configuration |
| `docs/*` | Documentation-only changes |

Branch from `main` and open a pull request back into `main`.

---

## Commit Conventions

Use [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <description>
```

Examples:

```text
feat(listings): add price filter to search
fix(driver-queue): correct distance sort order
chore(deps): upgrade Prisma to 6.x
docs(api): document pickup endpoints
refactor(auth): extract token generation helper
```

Common types:

`feat`, `fix`, `chore`, `docs`, `refactor`, `style`, `test`, `perf`

---

## Pull Request Workflow

1. Create a branch from `main`.
2. Make focused changes with clear commit messages.
3. Run lint/build checks for the affected app.
4. Update documentation if behaviour or configuration changes.
5. Open a pull request against `main`.
6. Describe:
   - What changed
   - Why it is needed
   - How it was tested
   - Any migration or environment-variable changes
7. Squash-merge when approved.

---

## Development Setup

```bash
# Backend
cd ReSource-Backend
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev

# User frontend
cd ../ReSource-Frontend
npm install
cp .env.example .env
npm run dev

# Collector frontend
cd ../ReSource-Collector-Frontend
npm install
cp .env.example .env
npm run dev
```

See [SETUP.md](./SETUP.md) for external service configuration.

---

## Coding Standards

### General

- Use ES modules (`import` / `export`).
- Prefer clear names over abbreviations.
- Keep functions small and single-purpose.
- Remove commented-out code before committing.
- Do not log secrets, tokens, passwords, or full personal data.
- Add comments only where the code is not self-explanatory.

### Backend (Express + Prisma)

- Routes define paths and middleware only.
- Controllers handle request/response and orchestration.
- Put reusable logic in `src/utils/` or `src/services/`.
- Use Prisma transactions for multi-step writes.
- Validate input with `express-validator`.
- Use appropriate HTTP status codes.
- Return consumer-friendly error messages.
- Do not expose internal stack traces to clients.

### Frontend (React + Vite)

- Use functional components and hooks.
- Lazy-load route pages with `React.lazy` and `Suspense`.
- Keep shared API logic in `src/hooks/api.js`.
- Use context providers for cross-cutting UI state.
- Use Sass partials with BEM-like naming.
- Keep components in `src/components/` and pages in `src/pages/`.
- Guard role-specific routes with the existing guard components.

### Naming Conventions

| Item | Convention | Example |
|------|-----------|---------|
| Files | `kebab-case` or existing pattern | `auth.middleware.js` |
| React components | `PascalCase` | `ListingCard.jsx` |
| Functions | `camelCase` | `getListingById` |
| Prisma models | `PascalCase` | `WasteListing` |
| Database fields | `snake_case` | `user_id`, `created_at` |
| API routes | `kebab-case` | `/api/waste-categories` |

---

## Database Changes

1. Edit `ReSource-Backend/prisma/schema.prisma`.
2. Create a migration:

```bash
cd ReSource-Backend
npx prisma migrate dev --name <descriptive-name>
```

3. Update [docs/DATABASE.md](./docs/DATABASE.md) if the model changes.
4. Update affected controllers, routes, and frontend types/forms.
5. Test the migration against a copy of realistic data.

Never edit an already-applied migration in a shared branch. Add a new migration instead.

---

## API Changes

- Add new endpoints to [API_REFERENCE.md](./API_REFERENCE.md).
- Document authentication requirements and request/response shapes.
- Keep error formats consistent.
- Add pagination to list endpoints.
- Consider backward compatibility for existing clients.

---

## Documentation Changes

- Keep the README feature list aligned with what is actually implemented.
- Update setup and deployment docs when environment variables change.
- Use placeholders such as `your-api-key` — never real credentials.
- Prefer Mermaid diagrams for flows and architecture.

---

## Testing

There is currently no automated test suite. Before opening a pull request:

- Run the affected app locally.
- Exercise the changed flow end to end.
- Check both English and Nepali UI where relevant.
- Verify role-based access with at least two roles.
- Check the browser console and backend logs for errors.

Suggested future work:

- Unit tests for pricing, distance, and dispatch ordering.
- Integration tests for auth, listings, pickup, and delivery.
- End-to-end tests with Playwright.

---

## Security

- Do not commit `.env`, `serviceAccountKey.json`, or `public/firebase-config.js`.
- Do not paste real tokens or personal data into issues or pull requests.
- Report vulnerabilities privately as described in [SECURITY.md](./SECURITY.md).
- If you accidentally commit a secret, revoke it immediately and rewrite history before publishing.

---

## Code of Conduct

Be respectful, constructive, and patient. Harassment, discrimination, and personal attacks are not acceptable. See [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).

---

## Questions

Open a GitHub issue for questions about the codebase, setup, or architecture. For security issues, use private reporting instead.
