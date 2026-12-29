<p align="center"><img src="public/shifty-mark.svg" alt="Shifty" width="72" height="72" /></p>

# Shifty

**Shift planning, absence coverage, Game Mode, and an employee's personal shift view for Juhon Siivousyritys in one demo.**

Shifty is a browser-based mini demo built for a job application to manage the daily shifts of a fictional cleaning team. A manager lands on the Dashboard, followed by the main Calendar, Team, Insights, and AI tabs. Employees can see only their own shifts, task list, working hours, and requests.

**AI is part of shift planning:** the chat uses Groq when `GROQ_API_KEY` is configured on the server; without the key or after a provider error, the same endpoint uses a deterministic route-optimization engine. AI balances workloads, reduces kilometers and minutes between locations, and preserves lunch windows. Every suggestion shows the old and new location, its effect on working hours, and a separate calendar preview; changes are not saved without **Approve changes**.

> Every team, person, and scenario is fictional. Do not enter real personal or confidential information. The demo is not connected to real business systems.

## Live Demo and Status

- **Live demo:** [shifty-demo.onrender.com](https://shifty-demo.onrender.com/) — desktop and mobile walkthroughs are documented below.
- **Source code:** [github.com/hiltunenjuho/shifty-demo](https://github.com/hiltunenjuho/shifty-demo).

| Role | Username | Password |
| --- | --- | --- |
| Manager | `demo` | `ShiftyDemo2026!` |
| Employee (Aino Laine) | `demo-worker` | `ShiftyDemo2026!` |

These credentials are public and intended **only for the demo**. The sign-in page also provides role-specific quick buttons. Each demo sign-in creates a separate temporary workspace: changes made by a manager do not transfer to an employee view or another visitor's data. A session expires after eight hours; the workspace is deleted during cleanup no earlier than 24 hours later. **Sign out** in the menu allows you to switch roles.

A role-specific guide appears on first sign-in. It can be skipped or reopened from the menu. That choice is remembered per role for the current browser-tab session.

### Example Workflows

1. Sign in as a manager. The **Dashboard** presents the current day, upcoming shifts, workload, and absences.
2. Open **Calendars** and switch between Week and Month views, or filter by location or employee. Confirmed, covered, conflicting, lunch, travel, and previewed suggestions are distinguished by text and color.
3. Open **Game Mode**, select a scenario, and proceed to the Inbox. Solve the task with a one-click AI solution or directly in the calendar.
4. Open **AI**, make a free-form request, or select **Optimize week** / **Create next month's shifts**. Review the change list and select **Preview in calendar** before approval.
5. Sign out or switch roles: as Aino, an employee sees only her own shifts, tasks, time tracking, and leave or shift-swap requests.

A manager can also add employees and locations, record availability, create recurring shifts, view weekly analytics and event history, and use the AI planner. AI suggestions are validated and never saved without separate approval. Registered manager accounts can create single-use invitations that let an employee join the same workspace; invitations cannot be created in a temporary demo workspace.

The five-person fictional team covers 12 fictional locations across different Helsinki areas. Locations include area and coordinate data, allowing the API to calculate realistic fictional distances and travel times. Employees have workdays with multiple visits, 30-minute lunch windows, and one already-covered absence for Aino. Team members do not require separate skill lists: shift allocation considers availability, workload, overlaps, lunch, and route.

## Screenshots

![Shifty dashboard showing the shift-planning interface](public/screenshot.png)

## Key Features

- **Accounts and identity:** sign-in, registration of a new manager workspace, single-use employee invitations, and isolated temporary demo workspaces.
- **Operations:** creation, editing, cancellation, and weekly recurrence of shifts; management of employees, 12 regional locations, coordinates, and availability.
- **Calendar:** week and month views, location and employee filtering, workload, and clear color coding for shift states.
- **Game Mode and Inbox:** scenario selection, notification badge, expandable task card, and AI or manual resolution.
- **Exceptions:** availability, workload, and overlap checks; substitute search; and shift reassignment.
- **Employee workflow:** personal shifts, time tracking, task list, and shift-swap, leave, and absence requests.
- **Overview:** notifications, event history, weekly workload statistics, and an AI summary in Insights.
- **AI, routes, and PWA:** Groq plus deterministic distance optimization, month planning, a visible change list, calendar preview and approval before saving, plus an installable app shell and user-specific offline shift-draft queue.
- **Appearance:** brand built around a dotless SVG logo, a deep crimson palette, and contrast corrections for dark and light themes. Finnish uses a 24-hour clock (`08:00`), while English uses a 12-hour clock (`8:00 AM`).
- **Scope:** this is a functional fictional job-application demo, not a production cleaning-company system.

## Technology Stack

- **Frontend:** React, TypeScript, and Vite; Finnish and English; installable PWA.
- **Backend:** ASP.NET Core 10 minimal API, JWT authentication, role boundaries, rate limits, and workspace-scoped data.
- **Database:** PostgreSQL in production; EF Core InMemory for local development without a database connection.
- **AI:** Groq through the server plus a deterministic rules-engine fallback. The user's request and limited pseudonymized scheduling context are sent to the service; the key never belongs in the browser. Full-month suggestions are validated before approval.
- **Offline:** an installable app shell and locally queued new-shift drafts. API responses are not cached offline.
- **Isolation:** every demo sign-in receives its own temporary workspace; registered workspaces can share data with invited employee accounts.

## Architecture and Code Layout

| Path | Responsibility |
| --- | --- |
| `src/` | React frontend, API client, and types; application startup is in `main.tsx` |
| `api/Shifty.Api/` | ASP.NET Core minimal API; `Program.cs` wires the database, JWT, CORS, limits, and endpoint modules |
| `api/Dockerfile` | Multi-stage .NET 10 image for publishing the API |
| `e2e/` | Mocked browser and UI tests |
| `integration/` | API, browser, concurrency, and simulated AI-provider integration tests |
| `pwa/` | Tests for offline and installation resources in the production build |
| `public/` | PWA icons and other directly published assets |
| `vite.config.ts` | Frontend, build, and PWA Workbox configuration |
| `render.yaml` | Render frontend and API services and their environment-variable references |
| `neon.ts` | Optional Neon branch lifecycle and `@neon/config` policy |

See [project_architecture.md](project_architecture.md) for a detailed architecture map and the main code paths.

## Requirements and Local Setup

You need Node.js (the Render build uses version 22), npm, and the .NET 10 SDK. Run commands from the project root in PowerShell.

1. Install dependencies: `npm ci`.
2. Start the API in the first terminal:

   ```powershell
   $env:ASPNETCORE_ENVIRONMENT = 'Development'
   dotnet run --project api\Shifty.Api\Shifty.Api.csproj --urls http://localhost:5080
   ```

3. Start the frontend in a second terminal: `npm run dev`.
4. Open the address reported by Vite, normally [localhost:5173](http://localhost:5173/).

The local Development API uses an in-memory database by default, so data is lost when the API restarts. It needs neither a database nor secrets for core functionality. `GROQ_API_KEY` enables the language model; without it, AI chat, optimization, and month planning use the deterministic rules engine. Use fictional data only. Production requires PostgreSQL and a separate JWT secret; see [project_roadmap.md](project_roadmap.md).

## Environment and Secrets

When developing with PostgreSQL, copy the environment-variable names from [api/.env.example](api/.env.example) and set their values in the API process environment. ASP.NET Core does not automatically load the project's `.env` file. Use a separate database or Neon branch for local development and testing, never the production database. [neon.ts](neon.ts) defines an optional `@neon/config` branch policy but does not transfer the connection string to the API process. In Render, configure secrets in the service's Environment view; never add a connection string to the repository.

**Never place secrets in the browser, source code, commits, or `VITE_` variables.** The demo credentials above are intentionally public and do not protect real data.

## Testing, Build, and Lint

```powershell
npm run lint
npm run build
npm run test:e2e -- --workers=1
npm run test:integration
npm run test:pwa
```

Tests use Playwright and a locally installed Chrome browser. The PWA test requires a successful build first. The integration test uses an in-memory database and simulated AI provider by default; the PostgreSQL concurrency test requires a separate test database in `SHIFTY_TEST_DATABASE_URL`. Never use a production database for testing.

Lint, the frontend and Release API builds, and the real-application desktop walkthrough (1280×800) and mobile walkthrough (390×844) are checked with every broader UI or AI change. Scenario, AI chat, month, preview, approval, calendar, role, theme, and information-dialog workflows are part of acceptance.

## Deployment

Deployment, required secret values, operational acceptance instructions, and known limitations are documented in [project_roadmap.md](project_roadmap.md). The production database schema is still created with `EnsureCreated`, not migrations, so an existing schema is not updated automatically. Check provider-specific free-tier limits, availability, and possible charges before deployment.

## License

Licensed under the [MIT License](LICENSE).

