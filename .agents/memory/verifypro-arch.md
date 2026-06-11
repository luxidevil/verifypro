---
name: VerifyPro platform architecture
description: Key decisions, quirks, and wiring details for the VerifyPro credits platform
---

## Stack
- Backend: Express 5 + Drizzle ORM + PostgreSQL (`artifacts/api-server`)
- Frontend: React + Vite + wouter + shadcn/ui + TanStack Query (`artifacts/web`)
- API client: Orval codegen → `lib/api-client-react` (re-exports everything from root `"."` export)

## Critical wiring decisions

**API client imports**: All hooks and types export from `"@workspace/api-client-react"` (the root export). Never use deep paths like `@workspace/api-client-react/custom-fetch` or `/src/generated/api.schemas` — they aren't registered sub-path exports.

**Auth token getter**: Call `setAuthTokenGetter(() => localStorage.getItem("auth_token"))` once at app init (in `api-setup.ts` via `setupApi()`). This wires the custom fetch to include the JWT on every request.

**JWT secret**: `JWT_SECRET` env var, falls back to a hardcoded dev value in `lib/auth.ts`.

**User profile endpoint**: `GET /api/auth/me` (NOT `/api/users/me`). Balance lives at `GET /api/users/me/balance`.

**Services list**: `GET /api/services` is PUBLIC (no auth required) — needed for landing page browsing.

## Seed accounts (password: admin123)
- admin@verifypro.com — isAdmin: true, 9999999 credits
- demo@example.com — isAdmin: false, 500 credits

**Why the initial seed failed**: A hardcoded bcrypt hash was used that didn't match the runtime bcrypt version (v6 installed at `/home/runner/workspace/node_modules/.pnpm/bcrypt@6.0.0`). Always generate hashes at runtime with `bcrypt.hash()`.

## USDT BEP20 details
- Admin wallet: `0xf6276d548ad04e317bc5c67d18d34ddba36d1907`
- USDT contract: `0x55d398326f99059ff775485246999027b3197955`
- BSCScan public API used for tx verification (no key required for basic lookup)
- Credit rate: 1 USD = 100 credits
