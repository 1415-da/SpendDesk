# SpendDesk

SpendDesk is a spend request and approval portal for teams working with Claude. **Claude prepares. Humans decide.** SpendDesk applies deterministic validation and policy checks, keeps a request history and supports public status links. It never moves money. The app itself has no AI features and sends no email.

## Architecture

```text
Claude ── remote HTTP MCP + workspace token ──┐
                                              ▼
People ── Next.js App Router ── TypeScript rules/actions
                    │                         │
                    └── session cookie ────────┤
                                              ▼
                                  Neon Postgres + Drizzle
                                              ▲
                           Vercel daily cron ──┘
```

## Local setup

Requirements: Node.js 20+, npm, a Neon Postgres database.

1. Clone this repository, run `npm install`, and copy `.env.example` to `.env.local`.
2. Create a Neon project and set its **pooled** connection string (`-pooler` hostname) in `.env.local` as `DATABASE_URL`. The app uses Neon’s serverless HTTP driver.
3. Set `NEXT_PUBLIC_APP_URL=http://localhost:3000`, a long random `CRON_SECRET`, and optionally `DEMO_PASSWORD` in `.env.local`.
4. Run `npm run db:generate` then `npm run db:migrate`.
5. Run `npm run seed` to add the demo user and example workspace data.
6. Run `npm run dev` and visit http://localhost:3000.

Demo login: `demo@spenddesk.app` / `Demo@12345` (unless `DEMO_PASSWORD` is set). Seeding prints the MCP URL and the configured demo password.

## Database and deploy

The Neon database endpoint currently uses AWS `us-east-2`; Vercel functions are pinned to `cle1` (Cleveland, Ohio), the Vercel region closest to that Neon region. Keep the function and database regions paired to reduce database round-trip latency if the Neon project is moved.

1. Create a free Neon Postgres project and copy the pooled connection string.
2. Push this repository to a Git provider and import it into Vercel on the Hobby plan.
3. Set `DATABASE_URL`, `NEXT_PUBLIC_APP_URL` (your public Vercel URL), `CRON_SECRET` (a long random value), and `DEMO_PASSWORD` in Vercel project settings for Production and Preview as needed.
4. Deploy once, then run `npm run db:migrate` and `npm run seed` from a trusted local shell where `DATABASE_URL` points at the production database.
5. Redeploy if environment variables changed. Vercel's Hobby cron runs `/api/cron/daily` once a day; the route requires `Authorization: Bearer $CRON_SECRET`.
6. Sign in, visit Connect Claude, add the remote MCP URL in Claude Settings → Connectors → Add custom connector, then start a fresh Claude chat and try the demo prompts.

Exact commands from clone to deployed:

```sh
git clone <repository-url> spenddesk
cd spenddesk
npm install
cp .env.example .env.local
# Add DATABASE_URL, NEXT_PUBLIC_APP_URL, CRON_SECRET and DEMO_PASSWORD to .env.local
npm run db:generate
npm run db:migrate
npm run seed
npm run dev
# Push the repository and import it in Vercel; configure the same environment variables.
# After the first deployment, migrate and seed with the production DATABASE_URL:
npm run db:migrate
npm run seed
```

## How to connect Claude

Open `/connect` after signing in and copy the workspace MCP URL. It contains a secret workspace token; treat it like a password. Add it as a custom remote MCP connector in Claude. The MCP endpoint accepts the token as a query parameter or a Bearer token. Available tools include creating and listing requests, retrieving request history, grouping spend, and checking a configured budget.

## Known limitations

- No email sending or password reset by email.
- No real payment processing, bank integrations or card issuance; “paid” is a status label only.
- Workspace token rotation, team invites, richer inline editing, advanced date filters, bulk approvals, and complete policy/budget editing are not yet implemented.
- The MVP exposes JSON request details in the manual web form. Claude-created requests use the validated structured MCP tool schema.
- The first cron release creates overdue bill and stale approval alerts. Budget threshold alerts and alert dismissal UI remain to be added.

## Quality commands

`npm run typecheck`, `npm run lint`, and `npm test`. Run `npm run perf:smoke` with the production server running to measure warm page and MCP timings. It creates a temporary session and MCP request, then removes them.

Warm up the database and app before recording the demo.
