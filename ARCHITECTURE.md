# Shifty — Architecture Map

> **Short version:** Browser → API → workspace-scoped database. The Juhon Siivousyritys demo provides managers with Dashboard, calendar, team, Insights, and AI views, plus a separate employee role. AI uses Groq, but the same routing engine works deterministically without a server key or after a provider error.
>
> Both diagrams have two columns. Read from top to bottom within a column; an arrow between columns shows the connection. Colors identify technologies, not readiness.

## 1 · Application at Runtime

```mermaid
flowchart LR
    subgraph client["CLIENT · browser"]
        direction TB
        person["Manager or employee"]
        ui["User interface<br/>React · TypeScript"]
        account["Sign-in and registration<br/>JWT in tab sessionStorage"]
        request["API client<br/>HTTPS · JSON"]
        pwa["Installable PWA<br/>Vite"]
        drafts["Offline drafts<br/>localStorage"]
        person --> account --> ui --> request
        ui -. install .-> pwa
        ui -. drafts .-> drafts
    end

    subgraph server["SERVER · API and data"]
        direction TB
        api["Shifty API<br/>C# · ASP.NET Core · .NET 10"]
        auth["JWT + Manager/Worker roles<br/>API permissions"]
        ef["Data handling<br/>Entity Framework Core"]
        database[("PostgreSQL<br/>Neon · per workspace")]
        memory[("InMemory<br/>local development")]
        groq["Groq API<br/>optional AI"]
        api --> auth --> ef --> database
        ef -. local .-> memory
        api -->|"pseudonymized context"| groq
        groq -->|"suggestion"| api
    end

    request -->|"API request"| api

    classDef react fill:#61DAFB,color:#10212B,stroke:#149ECA,stroke-width:2px,font-size:18px
    classDef typescript fill:#3178C6,color:#FFFFFF,stroke:#235A91,stroke-width:2px,font-size:18px
    classDef vite fill:#646CFF,color:#FFFFFF,stroke:#4249C8,stroke-width:2px,font-size:18px
    classDef dotnet fill:#512BD4,color:#FFFFFF,stroke:#3A1FA1,stroke-width:2px,font-size:18px
    classDef postgres fill:#4169E1,color:#FFFFFF,stroke:#2946A0,stroke-width:2px,font-size:18px
    classDef groq fill:#24292F,color:#FFFFFF,stroke:#111418,stroke-width:2px,font-size:18px
    classDef neutral fill:#6B7280,color:#FFFFFF,stroke:#4B5563,stroke-width:2px,font-size:18px

    class person neutral
    class ui react
    class account neutral
    class request typescript
    class pwa vite
    class drafts neutral
    class api dotnet
    class auth neutral
    class ef dotnet
    class database postgres
    class memory dotnet
    class groq groq
```

**Primary path:** browser → API → database. The browser does not connect directly to the database. Sign-in and registration create a JWT, and its workspace and role claims are scoped by the JWT key and additionally in every database query. A temporary demo sign-in always creates its own workspace; a registered manager's single-use invitation connects an employee to an existing workspace.

Offline drafts are stored in browser storage isolated by user identifier, but they do not make the API available offline. AI suggestions are validated during planning and approval and are not saved without the user's decision; the Groq key remains on the server. Game Mode and AI chat return a suggestion that the UI shows as a change list and with `status-proposed` markers in the calendar before separate approval. Next-month generation limits the batch size to an acceptable amount.

## 2 · From Change to Published Application

```mermaid
flowchart LR
    subgraph frontend["FRONTEND · Render Static Site"]
        direction TB
        webCode["Code change"]
        staticBuild["Render<br/>frontend build"]
        site["Render Static Site<br/>user interface"]
        webCode --> staticBuild --> site
    end

    subgraph backend["API · Render"]
        direction TB
        apiCode["GitHub repository"]
        render["Render Blueprint<br/>reads render.yaml"]
        docker["Docker build<br/>packages the API"]
        api["ASP.NET Core API"]
        database[("Neon PostgreSQL<br/>DATABASE_URL")]
        groq["Groq API<br/>GROQ_API_KEY"]
        apiCode --> render --> docker --> api
        database --> api
        api --> groq
    end

    classDef github fill:#24292F,color:#FFFFFF,stroke:#111418,stroke-width:2px,font-size:18px
    classDef hosting fill:#6B7280,color:#FFFFFF,stroke:#4B5563,stroke-width:2px,font-size:18px
    classDef docker fill:#2496ED,color:#FFFFFF,stroke:#1674BC,stroke-width:2px,font-size:18px
    classDef dotnet fill:#512BD4,color:#FFFFFF,stroke:#3A1FA1,stroke-width:2px,font-size:18px
    classDef postgres fill:#4169E1,color:#FFFFFF,stroke:#2946A0,stroke-width:2px,font-size:18px
    classDef groq fill:#24292F,color:#FFFFFF,stroke:#111418,stroke-width:2px,font-size:18px

    class webCode github
    class staticBuild hosting
    class site hosting
    class apiCode github
    class render hosting
    class docker docker
    class api dotnet
    class database postgres
    class groq groq
```

`render.yaml` connects the frontend's `VITE_API_URL` to the API's public address and the API's `ALLOWED_ORIGINS` to the frontend address. `DATABASE_URL`, `GROQ_API_KEY`, and the generated `JWT_SECRET` remain in the server environment. `neon.ts` contains an optional branch policy but does not contain a connection string or replace Render's environment settings.

## 3 · Repository Modules

| Path | Content and Dependency Direction |
| --- | --- |
| `src/main.tsx` | Starts the React application; loads the `App.tsx` UI and styles. |
| `src/App.tsx` | Dashboard-first navigation, Game Mode/Inbox flow, AI chat and approval, role-specific views, precise spotlight guidance, forms, and the offline queue UI. Calls `src/api.ts`. |
| `src/features/planning/PlanningCalendars.tsx` | Week and month calendars, location/employee filtering, workload summary, travel and lunch data, and highlighted previews of AI suggestions. |
| `src/api.ts` | The browser's single HTTP interface, API-address selection, error handling, and the offline-queue key. |
| `src/types.ts` | TypeScript types describing frontend API responses and form shapes. |
| `api/Shifty.Api/Program.cs` | Composition root: environment, PostgreSQL/InMemory, JWT, CORS, rate limiting, seed run, and endpoint-group registration. |
| `api/Shifty.Api/AuthEndpoints.cs` | Registration, demo and regular sign-in, own profile, and team invitations. |
| `api/Shifty.Api/OperationsEndpoints.cs` | Shifts, locations, employees, availability, exceptions, working hours, task lists, notifications, history, and analytics. |
| `api/Shifty.Api/AssistantEndpoints.cs` | Groq request, free-form chat, workload/distance optimization, month generation, deterministic fallback, side-effect-free scenario suggestion, and separate approval logging. |
| `api/Shifty.Api/Models.cs` | EF Core entities, relationship-level keys, and API records. |
| `api/Shifty.Api/SeedData.cs` | 12 locations with area and coordinate data, complete multi-visit workdays, 30-minute lunches, travel minutes, one covered absence, and demo users. |
| `api/Shifty.Api/ApiHelpers.cs` | Tokens, password material, workspace keys, locks, and event logging. |
| `api/Shifty.Api/GuestCleanupService.cs` | Scheduled cleanup of temporary demo workspaces. |
| `e2e/`, `integration/`, `pwa/` | Test layers from mocked UI to API integration and the production-build PWA experience. |

### Technology Color Legend

Color codes are recognizable (approximate) technology brand colors, not status indicators.

| Color | Technology | Where and Why |
| --- | --- | --- |
| <span style="color:#61DAFB">■</span> `#61DAFB` | React | Browser views and UI state. |
| <span style="color:#3178C6">■</span> `#3178C6` | TypeScript | Frontend types and API requests. |
| <span style="color:#E34F26">■</span> `#E34F26` | HTML | Browser document shell. |
| <span style="color:#1572B6">■</span> `#1572B6` | CSS | Application styles and responsive appearance. |
| <span style="color:#646CFF">■</span> `#646CFF` | Vite + PWA plugin | Frontend development and build tools and installable PWA. |
| <span style="color:#512BD4">■</span> `#512BD4` | C# + .NET 10 / ASP.NET Core | API, authentication, and business rules. |
| <span style="color:#512BD4">■</span> `#512BD4` | Entity Framework Core | API database operations. |
| <span style="color:#6B7280">■</span> `#6B7280` | JWT bearer | Identifies the signed-in user on protected API routes. |
| <span style="color:#4169E1">■</span> `#4169E1` | PostgreSQL + Npgsql | Persistent production database and its .NET connection. |
| <span style="color:#6B7280">■</span> `#6B7280` | Web Storage (`localStorage`) | Shift drafts waiting in the browser while offline. |
| <span style="color:#2496ED">■</span> `#2496ED` | Docker | Packaging the API for Render deployment. |
| <span style="color:#24292F">■</span> `#24292F` | GitHub | Source storage and deployment source for Render. |
| <span style="color:#24292F">■</span> `#24292F` | Render | Static frontend hosting and Docker-based API execution. |
| <span style="color:#24292F">■</span> `#24292F` | Groq API | Optional AI planner; the key remains on the server. |
| <span style="color:#2EAD33">■</span> `#2EAD33` | Playwright | Browser, PWA, and API integration tests. |
| <span style="color:#339933">■</span> `#339933` | Node.js + npm | Frontend dependency installation, development, and test commands. |

## Implemented and Approved

| Area | Status | Meaning |
| --- | --- | --- |
| Frontend, bilingual support, and workflows | ✅ Implemented and approved | The React UI, role-specific views, and shift operations have been checked in the published demo. |
| Accounts, invitations, role boundaries, and data model | ✅ Implemented and approved | Registration, single-use invitations, JWT, Manager/Worker roles, and workspace-scoped queries work. |
| PWA and offline draft queue | ✅ Implemented and approved | The installable shell and user-specific drafts have been checked; API responses are not cached. |
| Docker, Render, Neon, and PostgreSQL | ✅ Implemented and approved | The deployment pipeline, environment variables, and PostgreSQL operation were tested end to end. |
| Groq integration | ✅ Implemented and approved | The actual production key, model, validation, and separate user approval have been checked. |
| Tests | ✅ Approved | Lint, build, browser, PWA, and integration tests, plus the PostgreSQL concurrency test, have passed. |
| Published demo | ✅ Approved | Both roles, exceptions, AI, mobile, and desktop have been approved. |

The status is an acceptance recorded in the repository, not an automated measurement. If the provider, model, database schema, or key code changes, verify the impact and update this table. See deployment instructions in [ROADMAP.md](ROADMAP.md).

## Keep the Map Current

When a phase or technical subsystem is completed, update all of the following together:

1. this file's diagrams, module map, technologies, and **Implemented and Approved** table;
2. the Kanban tasks and phase status in [ROADMAP.md](ROADMAP.md).

Mark something complete only when its code change and required checks are complete. Always distinguish between **implemented in code** and **verified in the published environment**. Do not mark publication, secret, or device checks complete based on configuration alone.
