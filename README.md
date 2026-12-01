# RISPL Website

Next.js 16, Payload CMS 3, PostgreSQL 16. Staging and production rules are in Internal Book C.

## First run (about 10 minutes)
1. `cp .env.example .env`; set `PAYLOAD_SECRET` and `POSTGRES_PASSWORD` (match it in `DATABASE_URL`).
2. `npm install`
3. `npm run db:up` (needs Docker)
4. First time only: `DB_PUSH=true npm run dev`, or create and apply migrations (below).
5. `npm run db:seed` creates the first admin and the seven State drafts.
6. Open http://localhost:3000/admin

## Database
- Schema changes go through migrations: `npm run db:migrate:create`, commit `src/migrations/*`, apply with `npm run db:migrate`.
- Never leave `DB_PUSH=true` on staging or production.
- Backups: `scripts/backup.sh` (encrypted, kept 30 days). Restore into a scratch database first: `scripts/restore.sh <file>`.

## Checks
- `npm run typecheck`, `npm test`, `npm run build`. CI runs these plus migrations from an empty database.
- Health: `GET /api/health` (app and database).

## Environments
- `SITE_ENV=staging`: Basic Auth (`STAGING_USER`/`STAGING_PASS`) and noindex.
- `SITE_ENV=production`: refuses to start unless `SITE_GATES=on`.

## Deploy (staging)
- `.github/workflows/deploy-staging.yml` runs after CI passes on `main` once the repository variable `STAGING_DEPLOY` is `true` and the secrets `STAGING_HOST`, `STAGING_SSH_USER`, `STAGING_SSH_KEY` exist. It rolls back if `/api/health` does not turn healthy.
- `scripts/node-check.sh` decides whether RISPL's own server can host the site.
