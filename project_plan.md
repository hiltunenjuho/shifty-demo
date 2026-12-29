# Shifty — Project Plan & Quality Hardening

## Purpose & Positioning
Full-stack workforce & shift-planning demo (**React, TypeScript, C#/.NET 10, ASP.NET Core Minimal API, EF Core, PostgreSQL, Docker, Groq AI, Playwright**). Kept public as a flagship demonstration of end-to-end architecture, role-based access control (RBAC), route optimization, and human-in-the-loop AI validation.

## Quality & Hardening Goals
Before using Shifty actively in technical interviews, elevate it from a functional demo to a rock-solid, zero-bug showcase:
1. **End-to-End Bug Audit:** Fix any UI edge cases, mobile layout glitches, timezone/date boundary bugs, and state sync issues.
2. **Database Migrations:** Replace `EnsureCreated()` with proper EF Core Migrations (`dotnet ef migrations`) so schema updates apply cleanly without data loss.
3. **Comprehensive Test Coverage:** Expand Playwright E2E, integration, and PWA tests to cover every user flow (Manager, Worker, Game Mode scenarios, AI optimizer, offline queue).
