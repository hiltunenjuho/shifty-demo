# Shifty

Shifty is a Finnish/English PWA for planning fictional cleaning shifts and handling day-to-day changes.

- **Live demo:** https://hiltunenjuho.github.io/shifty-demo/
- **Source:** https://github.com/hiltunenjuho/shifty-demo
- **Demo account:** `demo` / `ShiftyDemo2026!`
- **License:** MIT

## What it demonstrates

Create and schedule cleaning shifts, match team skills to sites, record availability, handle absences and reassign a suitable replacement. Teams can also use site checklists, clock in/out, repeat weekly shifts, review notifications and activity, and check a compact workload summary. An optional AI planning helper returns validated suggestions that require explicit approval before saving.

The sample team, sites, account and schedule are fictional. New accounts get isolated workspaces; team members can join through a single-use invite code. No email, real personal information or external business system is required.

## Architecture

- **Web:** React 18, TypeScript, Vite, Tailwind CSS and Lucide.
- **API:** ASP.NET Core 10 minimal API with JWT authentication and workspace-scoped endpoints.
- **Data:** PostgreSQL via EF Core in the hosted service; EF InMemory for the development environment.
- **PWA:** Workbox app-shell precaching, install affordance, and locally queued offline shift drafts. Authenticated API responses are not cached.
- **AI:** Optional server-side Groq-compatible chat completion. Provider credentials never enter the browser bundle; suggestions are checked against scheduling rules and confirmed by the user.
- **Quality:** ESLint, strict TypeScript and Playwright end-to-end coverage.
- **Hosting:** GitHub Pages + Actions for the web app, Render for the .NET API and Neon for PostgreSQL.

## Live deployment configuration

The repository is intended to be named `shifty-demo`; the Vite base path and Pages workflow use `/shifty-demo/`. Enable GitHub Pages with **GitHub Actions** as the deployment source. Set the repository Actions variable `VITE_API_URL` to the deployed API origin (the Render blueprint uses `https://shifty-api.onrender.com`).

Deploy `render.yaml` and provide `DATABASE_URL` from a Neon project. Render generates `JWT_SECRET`; optionally set `GROQ_API_KEY` and `GROQ_MODEL` in the Render service's secret environment settings. The Groq-compatible provider can be rate-limited or unavailable on its free tier; the app reports that state rather than pretending the AI request succeeded. The Render free service may sleep and take time to wake. Free-tier limits and provider terms can change.

No local startup guide is included; this project is presented as a hosted demo. The deployment still requires the GitHub Pages, Render and Neon settings above to be configured by the repository owner.
