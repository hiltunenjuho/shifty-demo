# Shifty

Shifty is a Finnish/English PWA for planning fictional cleaning shifts and handling day-to-day changes.

- **Planned live demo:** https://hiltunenjuho.github.io/shifty-demo/ (requires deployment)
- **Planned source:** https://github.com/hiltunenjuho/shifty-demo (after repository rename)
- **Demo account:** `demo` / `ShiftyDemo2026!`
- **License:** MIT

## What it demonstrates

Create and schedule cleaning shifts, match team skills to sites, record availability, handle absences and reassign a suitable replacement. Teams can also use site checklists, clock in/out, repeat weekly shifts, review notifications and activity, and check a compact workload summary. An optional AI planning helper returns validated suggestions that require explicit approval before saving.

The sample team, sites, account and schedule are fictional. Each demo login creates a separate temporary workspace. Demo sessions expire after eight hours; their workspaces are removed after 24 hours, during the hourly cleanup or the next service start. Demo workspaces cannot create team invites. Registered accounts get persistent isolated workspaces; team members can join those through a single-use invite code. No email, real personal information or external business system is required.

## Architecture

- **Web:** React 18, TypeScript, Vite, Tailwind CSS and Lucide.
- **API:** ASP.NET Core 10 minimal API with JWT authentication and workspace-scoped endpoints.
- **Data:** PostgreSQL via EF Core in the hosted service; EF InMemory for the development environment.
- **PWA:** Workbox app-shell precaching, install affordance, and locally queued offline shift drafts. Authenticated API responses are not cached.
- **AI:** Server-side Groq-compatible chat completion when configured. The user's message and limited pseudonymized scheduling details are sent to the provider, so enter fictional data only. Provider credentials never enter the browser bundle; suggestions are checked against scheduling rules and confirmed by the user.
- **Quality:** ESLint, strict TypeScript, mocked browser tests, real API/browser integration tests against PostgreSQL, and a production PWA offline-shell test. Test-provider AI responses are simulated; the real provider requires separate configuration and verification.
- **Hosting:** GitHub Pages + Actions for the web app, Render for the .NET API and Neon for PostgreSQL.

## Live deployment configuration

The repository is intended to be named `shifty-demo`; the Vite base path and Pages workflow use `/shifty-demo/`. Enable GitHub Pages with **GitHub Actions** as the deployment source. Set the repository Actions variable `VITE_API_URL` to the deployed API origin (the Render blueprint uses `https://shifty-api.onrender.com`).

Deploy `render.yaml` and provide `DATABASE_URL` from a Neon project. Production startup requires PostgreSQL and a `JWT_SECRET` of at least 32 characters; Render generates the secret. Set `GROQ_API_KEY` and optionally `GROQ_MODEL` in the Render service's secret environment settings to use AI planning. The Groq-compatible provider can be rate-limited or unavailable on its free tier; the app reports that state rather than pretending the AI request succeeded. Core workflows still work without it. The Render free service may sleep and take time to wake. Free-tier limits and provider terms can change.

The database currently uses EF Core `EnsureCreated`, not migrations. It creates a new database schema but does not upgrade an existing one; schema changes require a planned migration before deploying to an existing database. Weekly summaries use UTC Monday-to-Monday boundaries. Offline shift drafts are stored in the browser for the current account and can be retried or removed; the app shell must have been cached before going offline. A draft whose response was lost can be retried without creating a duplicate.

Recurring shifts preserve the browser's local clock time across daylight-saving transitions. Ambiguous or nonexistent local times are rejected for review. Native install prompts and iOS installation must still be checked on actual devices. Groq publishes model- and organization-specific [rate limits](https://console.groq.com/docs/rate-limits); check the account's current limits and terms before configuring the service.

No local startup guide is included; this project is presented as a hosted demo. The deployment still requires the GitHub Pages, Render and Neon settings above to be configured by the repository owner.
