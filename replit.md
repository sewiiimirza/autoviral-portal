# AutoViral Portal — Workspace

## Overview

Full-stack admin portal for managing viral content pipelines. Built as a pnpm monorepo with React+Vite frontend and Express 5 API server backed by PostgreSQL.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec in `lib/api-spec`)
- **Frontend**: React + Vite, wouter routing, Recharts, shadcn/ui, Tailwind CSS v4
- **Session**: express-session with SESSION_SECRET env var

## Artifacts

- **AutoViral Portal** (`artifacts/autoviral`) — React+Vite frontend at path `/`
- **API Server** (`artifacts/api-server`) — Express 5 REST API at path `/api`

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Demo Credentials

| Role        | Email                   | Password  |
|-------------|-------------------------|-----------|
| super_admin | admin@autoviral.com     | admin123  |
| admin       | john@autoviral.com      | admin123  |
| user        | ali@autoviral.com       | user123   |

## Features & Pages

| Route        | Access              | Description                          |
|--------------|---------------------|--------------------------------------|
| `/login`     | Public              | Login page with session auth         |
| `/dashboard` | super_admin, admin  | Stats, charts, activity feed         |
| `/niches`    | super_admin, admin  | CRUD niche manager w/ permission gate|
| `/analytics` | super_admin, admin  | Platform performance, content charts |
| `/tools`     | All roles           | Tools hub with launch + CRUD for admins |
| `/billing`   | All roles           | Subscription plans & admin revenue   |
| `/users`     | super_admin only    | User management w/ permissions       |
| `/profile`   | All roles           | Edit profile, password, dark mode    |

## Auth / Permissions

- Password hashing: SHA-256 + salt "autoviral_salt"
- Role-based access: `super_admin`, `admin`, `user`
- Admin permissions: `canAccessNicheManager`, `canAccessAnalytics` (toggled per user)
- lib/api-zod exports only from `./generated/api` (not types subfolder — avoids TS2308)

## Architecture Notes

- `lib/api-spec` — OpenAPI spec source of truth
- `lib/api-client-react` — generated React Query hooks (do not edit manually)
- `lib/api-zod` — generated Zod schemas (do not edit manually)
- `lib/db` — Drizzle schema + migrations for users, niches, tools, plans, subscriptions
- Proxy routes traffic by path; all `/api` calls go to API server, `/` goes to frontend
