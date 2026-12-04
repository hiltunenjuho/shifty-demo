using System.Security.Claims;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace Shifty.Api;

public static class OperationsEndpoints
{
    public static void MapOperationsEndpoints(this WebApplication app)
    {
        var api = app.MapGroup("/api").RequireAuthorization();

        api.MapGet("/summary", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var now = DateTimeOffset.UtcNow;
            var startOfWeek = new DateTimeOffset(now.UtcDateTime.Date, TimeSpan.Zero).AddDays(-(((int)now.DayOfWeek + 6) % 7));
            var endOfWeek = startOfWeek.AddDays(7);
            var shifts = await db.Shifts.Where(item => item.WorkspaceId == workspaceId).ToListAsync(ct);
            return Results.Ok(new
            {
                upcomingShifts = shifts.Count(item => item.Kind == "work" && item.StartsAt >= now && item.Status is not ("cancelled" or "completed")),
                needsCover = shifts.Count(item => item.Status == "needs-cover"),
                completedThisWeek = shifts.Count(item => item.Status == "completed" && item.StartsAt >= startOfWeek && item.StartsAt < endOfWeek),
                teamCount = await db.Workers.CountAsync(item => item.WorkspaceId == workspaceId, ct),
                siteCount = await db.Sites.CountAsync(item => item.WorkspaceId == workspaceId, ct),
                hoursThisWeek = Math.Round(shifts.Where(item => item.Kind == "work" && item.StartsAt >= startOfWeek && item.StartsAt < endOfWeek && item.Status != "cancelled")
                    .Sum(item => (item.EndsAt - item.StartsAt).TotalHours), 1),
            });
        }).RequireAuthorization("ManagerOnly");

        api.MapGet("/workers", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var workerId = principal.IsInRole("Worker")
                ? Guid.Parse(principal.FindFirstValue("worker_id")!)
                : (Guid?)null;
            var workers = await db.Workers.Where(item => item.WorkspaceId == workspaceId &&
                    (workerId == null || item.Id == workerId)).OrderBy(item => item.Name).ToListAsync(ct);
            var shifts = await db.Shifts.Where(item => item.WorkspaceId == workspaceId && item.StartsAt >= DateTimeOffset.UtcNow && item.Status != "cancelled").ToListAsync(ct);
            return Results.Ok(workers.Select(worker => new
            {
                id = worker.Id,
                name = worker.Name,
                nextShift = shifts.Where(item => item.WorkerId == worker.Id).OrderBy(item => item.StartsAt).Select(item => item.StartsAt).FirstOrDefault(),
                upcomingCount = shifts.Count(item => item.WorkerId == worker.Id && item.Kind == "work" && item.Status != "cancelled"),
            }));
        });

        api.MapPost("/workers", async (
            WorkerRequest request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length > 80)
                return Results.BadRequest(new { error = "Enter a team member name (80 characters maximum)." });
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var worker = new Worker
            {
                Id = Guid.NewGuid(), WorkspaceId = workspaceId, Name = request.Name.Trim(),
            };
            db.Workers.Add(worker);
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal), "worker.created",
                $"Added team member {worker.Name}.", ct);
            return Results.Created($"/api/workers/{worker.Id}", new { id = worker.Id, name = worker.Name });
        }).RequireAuthorization("ManagerOnly");

        api.MapGet("/sites", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var siteIds = principal.IsInRole("Worker")
                ? await db.Shifts.Where(item => item.WorkspaceId == workspaceId &&
                    item.WorkerId == Guid.Parse(principal.FindFirstValue("worker_id")!))
                    .Select(item => item.SiteId).Distinct().ToListAsync(ct)
                : null;
            var sites = await db.Sites.Where(item => item.WorkspaceId == workspaceId &&
                    (siteIds == null || siteIds.Contains(item.Id))).OrderBy(item => item.Name).ToListAsync(ct);
            return Results.Ok(sites.Select(site => new
            {
                id = site.Id, name = site.Name, address = site.Address, visitNotes = site.VisitNotes,
                checklist = ApiHelpers.DeserializeStrings(site.ChecklistJson),
                area = site.Area, latitude = site.Latitude, longitude = site.Longitude,
            }));
        });

        api.MapPost("/sites", async (
            SiteRequest request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Address))
                return Results.BadRequest(new { error = "A site name and address are required." });
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var site = new Site
            {
                Id = Guid.NewGuid(), WorkspaceId = workspaceId, Name = request.Name.Trim(), Address = request.Address.Trim(),
                VisitNotes = request.VisitNotes.Trim(),
                ChecklistJson = JsonSerializer.Serialize((request.Checklist ?? []).Where(value => !string.IsNullOrWhiteSpace(value)).Take(20)),
                Area = string.IsNullOrWhiteSpace(request.Area) ? "Keskusta" : request.Area.Trim(),
                Latitude = request.Latitude ?? 60.1699,
                Longitude = request.Longitude ?? 24.9384,
            };
            db.Sites.Add(site);
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal), "site.created",
                $"Added site {site.Name}.", ct);
            return Results.Created($"/api/sites/{site.Id}", new { id = site.Id, name = site.Name });
        }).RequireAuthorization("ManagerOnly");

        api.MapGet("/shifts", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var workerId = principal.IsInRole("Worker")
                ? Guid.Parse(principal.FindFirstValue("worker_id")!)
                : (Guid?)null;
            return Results.Ok(await BuildShiftListAsync(db, workspaceId, workerId, ct));
        });

        api.MapPost("/shifts", async (
            ShiftRequest request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            if (request.ClientRequestId == Guid.Empty)
                return Results.BadRequest(new { error = "A draft identifier cannot be empty." });
            if (request.ClientRequestId is Guid draftId)
            {
                var existing = await db.Shifts.FirstOrDefaultAsync(item => item.Id == draftId, ct);
                if (existing is not null)
                {
                    if (existing.WorkspaceId != workspaceId || existing.RecurrenceGroup is not null || !MatchesRequest(existing, request))
                        return Results.Conflict(new { error = "This draft identifier has already been used for a different shift." });
                    return Results.Ok(await BuildShiftAsync(db, existing, ct));
                }
            }
            var validation = await ValidateShiftAsync(db, workspaceId, request.SiteId, request.WorkerId,
                request.StartsAt, request.EndsAt, null, ct);
            if (validation is not null)
                return Results.Conflict(new { error = validation });
            var site = await db.Sites.SingleAsync(item => item.Id == request.SiteId && item.WorkspaceId == workspaceId, ct);
            var shift = NewShift(workspaceId, request, site);
            db.Shifts.Add(shift);
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal), "shift.created",
                $"Scheduled a shift at {site.Name}.", ct);
            var result = await BuildShiftAsync(db, shift, ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return Results.Created($"/api/shifts/{shift.Id}", result);
        }).RequireAuthorization("ManagerOnly");

        api.MapPut("/shifts/{id:guid}", async (
            Guid id, ShiftRequest request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            var shift = await db.Shifts.FirstOrDefaultAsync(item => item.Id == id && item.WorkspaceId == workspaceId, ct);
            if (shift is null)
                return Results.NotFound(new { error = "Shift not found." });
            if (shift.Status is "completed" or "cancelled" or "in-progress")
                return Results.Conflict(new { error = "A started or finished shift cannot be edited." });
            var validation = await ValidateShiftAsync(db, workspaceId, request.SiteId, request.WorkerId,
                request.StartsAt, request.EndsAt, shift.Id, ct);
            if (validation is not null)
                return Results.Conflict(new { error = validation });
            var site = await db.Sites.SingleAsync(item => item.Id == request.SiteId && item.WorkspaceId == workspaceId, ct);
            if (shift.SiteId != request.SiteId)
                shift.ChecklistJson = JsonSerializer.Serialize(ApiHelpers.DeserializeStrings(site.ChecklistJson)
                    .Select((title, index) => new SeedData.ChecklistItem($"{site.Id:N}-{index}", title, false)));
            shift.SiteId = request.SiteId;
            shift.WorkerId = request.WorkerId;
            shift.StartsAt = request.StartsAt.ToUniversalTime();
            shift.EndsAt = request.EndsAt.ToUniversalTime();
            shift.Note = request.Note?.Trim();
            shift.Status = request.WorkerId is null ? "unassigned" : "planned";
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal),
                "shift.updated", $"Updated a shift at {site.Name}.", ct);
            var result = await BuildShiftAsync(db, shift, ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return Results.Ok(result);
        }).RequireAuthorization("ManagerOnly");

        api.MapDelete("/shifts/{id:guid}", async (
            Guid id, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            var shift = await db.Shifts.FirstOrDefaultAsync(item => item.Id == id && item.WorkspaceId == workspaceId, ct);
            if (shift is null)
                return Results.NotFound(new { error = "Shift not found." });
            if (shift.Status is "completed" or "cancelled" or "in-progress")
                return Results.Conflict(new { error = "A started or finished shift cannot be cancelled." });
            shift.Status = "cancelled";
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal),
                "shift.cancelled", "Cancelled a planned shift.", ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization("ManagerOnly");

        api.MapPost("/shifts/recurring", async (
            RecurringShiftRequest request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            if (request.Weeks is < 2 or > 12)
                return Results.BadRequest(new { error = "Repeat a shift between 2 and 12 weeks." });
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            if (request.ClientRequestId == Guid.Empty)
                return Results.BadRequest(new { error = "A draft identifier cannot be empty." });
            if (request.ClientRequestId is Guid draftId)
            {
                var existing = await db.Shifts.FirstOrDefaultAsync(item => item.Id == draftId, ct);
                if (existing is not null)
                {
                    var expected = new ShiftRequest(request.SiteId, request.WorkerId, request.StartsAt, request.EndsAt, request.Note);
                    if (existing.WorkspaceId != workspaceId || existing.RecurrenceGroup != draftId.ToString("N") ||
                        !MatchesRequest(existing, expected) ||
                        await db.Shifts.CountAsync(item => item.WorkspaceId == workspaceId && item.RecurrenceGroup == existing.RecurrenceGroup, ct) != request.Weeks)
                        return Results.Conflict(new { error = "This draft identifier has already been used for a different series." });
                    return Results.Ok(new { created = request.Weeks, recurrenceGroup = existing.RecurrenceGroup });
                }
            }
            var site = await db.Sites.FirstOrDefaultAsync(item => item.Id == request.SiteId && item.WorkspaceId == workspaceId, ct);
            if (site is null)
                return Results.BadRequest(new { error = "Choose a site in this workspace." });
            TimeZoneInfo timeZone;
            try
            {
                timeZone = string.IsNullOrWhiteSpace(request.TimeZone)
                    ? TimeZoneInfo.Utc
                    : TimeZoneInfo.FindSystemTimeZoneById(request.TimeZone);
            }
            catch (TimeZoneNotFoundException)
            {
                return Results.BadRequest(new { error = "Choose a valid time zone." });
            }
            catch (InvalidTimeZoneException)
            {
                return Results.BadRequest(new { error = "The selected time zone is invalid." });
            }
            var localStart = TimeZoneInfo.ConvertTime(request.StartsAt, timeZone).DateTime;
            var localEnd = TimeZoneInfo.ConvertTime(request.EndsAt, timeZone).DateTime;
            var groupId = (request.ClientRequestId ?? Guid.NewGuid()).ToString("N");
            var created = new List<CleaningShift>();
            for (var week = 0; week < request.Weeks; week++)
            {
                var startLocal = localStart.AddDays(week * 7);
                var endLocal = localEnd.AddDays(week * 7);
                if (timeZone.IsInvalidTime(startLocal) || timeZone.IsInvalidTime(endLocal) ||
                    timeZone.IsAmbiguousTime(startLocal) || timeZone.IsAmbiguousTime(endLocal))
                    return Results.Conflict(new { error = $"Week {week + 1}: the selected local time is ambiguous or does not exist due to a clock change." });
                var start = new DateTimeOffset(startLocal, timeZone.GetUtcOffset(startLocal)).ToUniversalTime();
                var end = new DateTimeOffset(endLocal, timeZone.GetUtcOffset(endLocal)).ToUniversalTime();
                var validation = await ValidateShiftAsync(db, workspaceId, request.SiteId, request.WorkerId, start, end, null, ct);
                if (validation is not null)
                    return Results.Conflict(new { error = $"Week {week + 1}: {validation}" });
                created.Add(NewShift(workspaceId,
                    new ShiftRequest(request.SiteId, request.WorkerId, start, end, request.Note,
                        week == 0 ? request.ClientRequestId : null), site, groupId));
                db.Shifts.Add(created[^1]);
            }
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal), "shift.recurring_created",
                $"Created {created.Count} weekly shifts at {site.Name}.", ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return Results.Created("/api/shifts", new { created = created.Count, recurrenceGroup = groupId });
        }).RequireAuthorization("ManagerOnly");

        api.MapPost("/shifts/{id:guid}/absence", async (
            Guid id, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            var shift = await db.Shifts.FirstOrDefaultAsync(item => item.Id == id && item.WorkspaceId == workspaceId, ct);
            if (shift is null)
                return Results.NotFound(new { error = "Shift not found." });
            if (shift.Status is not ("planned" or "unassigned"))
                return Results.Conflict(new { error = "Only planned or unassigned shifts can be marked for cover." });
            shift.Status = "needs-cover";
            var candidates = await FindCandidatesAsync(db, workspaceId, shift, ct);
            db.Notifications.Add(new AppNotification
            {
                Id = Guid.NewGuid(), WorkspaceId = workspaceId, Title = "A shift needs cover",
                Detail = $"Find a replacement for {shift.StartsAt.ToLocalTime():ddd, HH:mm} at {(await db.Sites.SingleAsync(site => site.Id == shift.SiteId, ct)).Name}.",
                CreatedAt = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal), "shift.absence_reported",
                "Marked a shift as needing cover.", ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return Results.Ok(new { candidates });
        }).RequireAuthorization("ManagerOnly");

        api.MapGet("/shifts/{id:guid}/cover-candidates", async (
            Guid id, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var shift = await db.Shifts.FirstOrDefaultAsync(item => item.Id == id && item.WorkspaceId == workspaceId, ct);
            if (shift is null)
                return Results.NotFound(new { error = "Shift not found." });
            if (shift.Status != "needs-cover")
                return Results.Conflict(new { error = "This shift does not need cover." });
            return Results.Ok(new { candidates = await FindCandidatesAsync(db, workspaceId, shift, ct) });
        }).RequireAuthorization("ManagerOnly");

        api.MapPost("/shifts/{id:guid}/cover", async (
            Guid id, ReassignRequest request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            var shift = await db.Shifts.FirstOrDefaultAsync(item => item.Id == id && item.WorkspaceId == workspaceId, ct);
            if (shift is null)
                return Results.NotFound(new { error = "Shift not found." });
            if (shift.Status != "needs-cover")
                return Results.Conflict(new { error = "Mark the shift as needing cover before reassigning it." });
            var validation = await ValidateShiftAsync(db, workspaceId, shift.SiteId, request.WorkerId,
                shift.StartsAt, shift.EndsAt, shift.Id, ct);
            if (validation is not null)
                return Results.Conflict(new { error = validation });
            shift.WorkerId = request.WorkerId;
            shift.Status = "planned";
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal), "shift.reassigned",
                "Assigned a replacement team member to a shift.", ct);
            var result = await BuildShiftAsync(db, shift, ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return Results.Ok(result);
        }).RequireAuthorization("ManagerOnly");

        api.MapPost("/shifts/{id:guid}/clock", async (
            Guid id, ClockRequest request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            var shift = await db.Shifts.FirstOrDefaultAsync(item => item.Id == id && item.WorkspaceId == workspaceId, ct);
            if (shift is null)
                return Results.NotFound(new { error = "Shift not found." });
            if (principal.IsInRole("Worker") &&
                (!Guid.TryParse(principal.FindFirstValue("worker_id"), out var assignedWorker) || shift.WorkerId != assignedWorker))
                return Results.Forbid();
            if (request.Action == "start" && shift.ClockedInAt is null && shift.Status == "planned")
            {
                shift.ClockedInAt = DateTimeOffset.UtcNow;
                shift.Status = "in-progress";
            }
            else if (request.Action == "stop" && shift.Status == "in-progress" && shift.ClockedInAt is not null && shift.ClockedOutAt is null)
            {
                shift.ClockedOutAt = DateTimeOffset.UtcNow;
                shift.Status = "completed";
            }
            else
                return Results.Conflict(new { error = "That clock action is not available for this shift." });
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal),
                request.Action == "start" ? "shift.clocked_in" : "shift.clocked_out", "Updated a shift time entry.", ct);
            var result = await BuildShiftAsync(db, shift, ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return Results.Ok(result);
        });

        api.MapPatch("/shifts/{id:guid}/checklist", async (
            Guid id, ChecklistRequest request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            var shift = await db.Shifts.FirstOrDefaultAsync(item => item.Id == id && item.WorkspaceId == workspaceId, ct);
            if (shift is null)
                return Results.NotFound(new { error = "Shift not found." });
            if (principal.IsInRole("Worker") &&
                (!Guid.TryParse(principal.FindFirstValue("worker_id"), out var assignedWorker) || shift.WorkerId != assignedWorker))
                return Results.Forbid();
            var tasks = ParseChecklist(shift.ChecklistJson);
            var index = tasks.FindIndex(item => item.Id == request.ItemId);
            if (index < 0)
                return Results.NotFound(new { error = "Checklist item not found." });
            tasks[index] = tasks[index] with { Done = request.Done };
            shift.ChecklistJson = JsonSerializer.Serialize(tasks);
            await db.SaveChangesAsync(ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return Results.Ok(tasks);
        });

        api.MapGet("/availability", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var workerId = principal.IsInRole("Worker")
                ? Guid.Parse(principal.FindFirstValue("worker_id")!)
                : (Guid?)null;
            var entries = await db.Availability.Where(item => item.WorkspaceId == workspaceId &&
                    item.EndsAt >= DateTimeOffset.UtcNow && (workerId == null || item.WorkerId == workerId))
                .OrderBy(item => item.StartsAt).ToListAsync(ct);
            var workers = await db.Workers.Where(item => item.WorkspaceId == workspaceId &&
                    (workerId == null || item.Id == workerId)).ToDictionaryAsync(item => item.Id, ct);
            return Results.Ok(entries.Select(item => new
            {
                id = item.Id, workerId = item.WorkerId, workerName = workers.GetValueOrDefault(item.WorkerId)?.Name ?? "Team member",
                startsAt = item.StartsAt, endsAt = item.EndsAt, isAvailable = item.IsAvailable, label = item.Label,
            }));
        });

        api.MapPost("/availability", async (
            AvailabilityRequest request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            if (principal.IsInRole("Worker") &&
                (!Guid.TryParse(principal.FindFirstValue("worker_id"), out var assignedWorker) ||
                 request.WorkerId != assignedWorker))
                return Results.Forbid();
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            if (request.EndsAt <= request.StartsAt || request.EndsAt - request.StartsAt > TimeSpan.FromDays(31) ||
                string.IsNullOrWhiteSpace(request.Label))
                return Results.BadRequest(new { error = "Availability dates must form a valid window of at most 31 days." });
            if (!await db.Workers.AnyAsync(item => item.Id == request.WorkerId && item.WorkspaceId == workspaceId, ct))
                return Results.BadRequest(new { error = "Choose a team member in this workspace." });
            var entry = new Availability
            {
                Id = Guid.NewGuid(), WorkspaceId = workspaceId, WorkerId = request.WorkerId,
                StartsAt = request.StartsAt.ToUniversalTime(), EndsAt = request.EndsAt.ToUniversalTime(), IsAvailable = request.IsAvailable,
                Label = request.Label.Trim()[..Math.Min(request.Label.Trim().Length, 100)],
            };
            db.Availability.Add(entry);
            await db.SaveChangesAsync(ct);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal),
                request.IsAvailable ? "availability.added" : "availability.unavailable", "Updated team availability.", ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return Results.Created($"/api/availability/{entry.Id}", new { id = entry.Id });
        });

        api.MapPost("/worker/requests", async (
            WorkerRequestEntry request, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            if (!principal.IsInRole("Worker") ||
                !Guid.TryParse(principal.FindFirstValue("worker_id"), out var workerId))
                return Results.Forbid();
            if (request.Type is not ("shift-swap" or "leave") ||
                string.IsNullOrWhiteSpace(request.Note) || request.Note.Length > 300)
                return Results.BadRequest(new { error = "Choose a request type and add a note of up to 300 characters." });
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var worker = await db.Workers.SingleAsync(item => item.Id == workerId && item.WorkspaceId == workspaceId, ct);
            var detail = request.Type == "shift-swap"
                ? $"{worker.Name} requested a shift swap: {request.Note.Trim()}"
                : $"{worker.Name} sent a leave request from {request.StartsAt:yyyy-MM-dd} to {request.EndsAt:yyyy-MM-dd}: {request.Note.Trim()}";
            if (request.Type == "shift-swap")
            {
                var shift = await db.Shifts.FirstOrDefaultAsync(item => item.Id == request.ShiftId &&
                    item.WorkspaceId == workspaceId && item.WorkerId == workerId, ct);
                if (shift is null || shift.Status is "completed" or "cancelled" or "in-progress")
                    return Results.Conflict(new { error = "Choose an upcoming shift that can be swapped." });
            }
            if (request.Type == "leave" && (request.StartsAt is null ||
                request.EndsAt is null || request.EndsAt <= request.StartsAt))
                return Results.BadRequest(new { error = "Choose a valid leave date range." });
            db.Notifications.Add(new AppNotification
            {
                Id = Guid.NewGuid(), WorkspaceId = workspaceId,
                Title = request.Type == "shift-swap" ? "Shift swap request" : "Leave request",
                Detail = detail, CreatedAt = DateTimeOffset.UtcNow,
            });
            await ApiHelpers.LogActivityAsync(db, workspaceId, worker.Name, "worker.requested",
                detail, ct);
            await db.SaveChangesAsync(ct);
            return Results.Accepted();
        });

        api.MapGet("/notifications", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var items = await db.Notifications.Where(item => item.WorkspaceId == workspaceId)
                .OrderByDescending(item => item.CreatedAt).Take(30).ToListAsync(ct);
            return Results.Ok(items.Select(item => new
            {
                id = item.Id, title = item.Title, detail = item.Detail, createdAt = item.CreatedAt, read = item.ReadAt != null,
            }));
        }).RequireAuthorization("ManagerOnly");

        api.MapPost("/notifications/{id:guid}/read", async (
            Guid id, ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var item = await db.Notifications.FirstOrDefaultAsync(notification =>
                notification.Id == id && notification.WorkspaceId == workspaceId, ct);
            if (item is null)
                return Results.NotFound(new { error = "Notification not found." });
            item.ReadAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        api.MapGet("/activity", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var events = await db.Activity.Where(item => item.WorkspaceId == workspaceId)
                .OrderByDescending(item => item.CreatedAt).Take(40).ToListAsync(ct);
            return Results.Ok(events);
        }).RequireAuthorization("ManagerOnly");

        api.MapGet("/analytics", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var now = DateTimeOffset.UtcNow;
            var start = new DateTimeOffset(now.UtcDateTime.Date, TimeSpan.Zero).AddDays(-(((int)now.DayOfWeek + 6) % 7));
            var shifts = await db.Shifts.Where(item => item.WorkspaceId == workspaceId && item.Status != "cancelled" && item.StartsAt >= start && item.StartsAt < start.AddDays(7))
                .ToListAsync(ct);
            var workers = await db.Workers.Where(item => item.WorkspaceId == workspaceId).ToListAsync(ct);
            return Results.Ok(new
            {
                totalShifts = shifts.Count(item => item.Kind == "work"),
                completed = shifts.Count(item => item.Status == "completed"),
                needsCover = shifts.Count(item => item.Status == "needs-cover"),
                plannedHours = Math.Round(shifts.Where(item => item.Kind == "work").Sum(item => (item.EndsAt - item.StartsAt).TotalHours), 1),
                completedHours = Math.Round(shifts.Where(item => item.Status == "completed")
                    .Sum(item => ((item.ClockedOutAt ?? item.EndsAt) - (item.ClockedInAt ?? item.StartsAt)).TotalHours), 1),
                byWorker = workers.Select(worker => new
                {
                    worker = worker.Name,
                    shifts = shifts.Count(item => item.WorkerId == worker.Id && item.Kind == "work"),
                    hours = Math.Round(shifts.Where(item => item.WorkerId == worker.Id && item.Kind == "work")
                        .Sum(item => (item.EndsAt - item.StartsAt).TotalHours), 1),
                }),
            });
        }).RequireAuthorization("ManagerOnly");

        api.MapGet("/team", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            return Results.Ok(await db.Users.Where(user => user.WorkspaceId == workspaceId)
                .OrderBy(user => user.Username)
                .Select(user => new { username = user.Username, role = user.Role, workerId = user.WorkerId })
                .ToListAsync(ct));
        });

        api.MapPost("/demo/reset", async (
            ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken ct) =>
        {
            if (ApiHelpers.Username(principal) != SeedData.DemoUsername && !ApiHelpers.IsGuest(principal))
                return Results.Forbid();
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            await using var transaction = await ApiHelpers.LockWorkspaceAsync(db, workspaceId, ct);
            var workspace = await db.Workspaces.SingleAsync(item => item.Id == workspaceId, ct);
            db.Activity.RemoveRange(db.Activity.Where(item => item.WorkspaceId == workspaceId));
            db.Notifications.RemoveRange(db.Notifications.Where(item => item.WorkspaceId == workspaceId));
            db.Availability.RemoveRange(db.Availability.Where(item => item.WorkspaceId == workspaceId));
            db.Shifts.RemoveRange(db.Shifts.Where(item => item.WorkspaceId == workspaceId));
            db.Sites.RemoveRange(db.Sites.Where(item => item.WorkspaceId == workspaceId));
            db.Workers.RemoveRange(db.Workers.Where(item => item.WorkspaceId == workspaceId &&
                !db.Users.Any(user => user.WorkerId == item.Id)));
            db.Invites.RemoveRange(db.Invites.Where(item => item.WorkspaceId == workspaceId));
            await db.SaveChangesAsync(ct);
            await SeedData.PopulateWorkspaceAsync(db, workspace, ApiHelpers.Username(principal), ct);
            if (transaction is not null)
                await transaction.CommitAsync(ct);
            return Results.Ok(new { message = "The demo workspace has been reset." });
        }).RequireAuthorization("ManagerOnly");
    }

    public static async Task<object> BuildShiftListAsync(
        ShiftyDbContext db, Guid workspaceId, Guid? workerId = null, CancellationToken ct = default)
    {
        var shifts = await db.Shifts.Where(item => item.WorkspaceId == workspaceId &&
                (workerId == null || item.WorkerId == workerId))
            .OrderBy(item => item.StartsAt).ToListAsync(ct);
        var workers = await db.Workers.Where(item => item.WorkspaceId == workspaceId).ToDictionaryAsync(item => item.Id, ct);
        var sites = await db.Sites.Where(item => item.WorkspaceId == workspaceId).ToDictionaryAsync(item => item.Id, ct);
        return shifts.Select(shift =>
        {
            var previous = shifts.LastOrDefault(candidate =>
                candidate.Kind == "work" && shift.Kind == "work" &&
                candidate.WorkerId == shift.WorkerId &&
                candidate.StartsAt < shift.StartsAt &&
                candidate.StartsAt.Date == shift.StartsAt.Date);
            return ShiftView(shift, workers, sites, previous);
        }).ToArray();
    }

    public static async Task<object> BuildShiftAsync(ShiftyDbContext db, CleaningShift shift, CancellationToken ct)
    {
        var worker = shift.WorkerId is null ? null : await db.Workers.FindAsync([shift.WorkerId.Value], ct);
        var site = await db.Sites.FindAsync([shift.SiteId], ct);
        return new
        {
            id = shift.Id, workerId = shift.WorkerId, workerName = worker?.Name ?? "Unassigned",
            siteId = shift.SiteId, siteName = site?.Name ?? "Unknown site", siteAddress = site?.Address ?? "",
            startsAt = shift.StartsAt, endsAt = shift.EndsAt, status = shift.Status, note = shift.Note,
            checklist = ParseChecklist(shift.ChecklistJson), recurrenceGroup = shift.RecurrenceGroup,
            clockedInAt = shift.ClockedInAt, clockedOutAt = shift.ClockedOutAt, kind = shift.Kind,
            siteArea = site?.Area ?? "Keskusta", latitude = site?.Latitude ?? 60.1699,
            longitude = site?.Longitude ?? 24.9384, travelMinutesFromPrevious = 0, travelKmFromPrevious = 0,
        };
    }

    public static List<SeedData.ChecklistItem> ParseChecklist(string json)
    {
        try
        {
            return JsonSerializer.Deserialize<List<SeedData.ChecklistItem>>(json) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    private static object ShiftView(
        CleaningShift shift, Dictionary<Guid, Worker> workers, Dictionary<Guid, Site> sites,
        CleaningShift? previous)
    {
        workers.TryGetValue(shift.WorkerId ?? Guid.Empty, out var worker);
        sites.TryGetValue(shift.SiteId, out var site);
        sites.TryGetValue(previous?.SiteId ?? Guid.Empty, out var previousSite);
        var travel = site is not null && previousSite is not null ? SeedData.GetTravel(previousSite, site) : (0d, 0);
        return new
        {
            id = shift.Id, workerId = shift.WorkerId, workerName = worker?.Name ?? "Unassigned",
            siteId = shift.SiteId, siteName = site?.Name ?? "Unknown site", siteAddress = site?.Address ?? "",
            startsAt = shift.StartsAt, endsAt = shift.EndsAt, status = shift.Status, note = shift.Note,
            checklist = ParseChecklist(shift.ChecklistJson), recurrenceGroup = shift.RecurrenceGroup,
            clockedInAt = shift.ClockedInAt, clockedOutAt = shift.ClockedOutAt, kind = shift.Kind,
            siteArea = site?.Area ?? "Keskusta", latitude = site?.Latitude ?? 60.1699,
            longitude = site?.Longitude ?? 24.9384,
            travelMinutesFromPrevious = travel.Item2, travelKmFromPrevious = travel.Item1,
        };
    }

    public static CleaningShift NewShift(Guid workspaceId, ShiftRequest request, Site site, string? recurrenceGroup = null) => new()
    {
        Id = request.ClientRequestId ?? Guid.NewGuid(), WorkspaceId = workspaceId, WorkerId = request.WorkerId, SiteId = request.SiteId,
        StartsAt = request.StartsAt.ToUniversalTime(), EndsAt = request.EndsAt.ToUniversalTime(), Status = request.WorkerId is null ? "unassigned" : "planned",
        Note = request.Note?.Trim(), RecurrenceGroup = recurrenceGroup, Kind = "work",
        ChecklistJson = JsonSerializer.Serialize(ApiHelpers.DeserializeStrings(site.ChecklistJson)
            .Select((title, index) => new SeedData.ChecklistItem($"{site.Id:N}-{index}", title, false))),
    };

    private static bool MatchesRequest(CleaningShift shift, ShiftRequest request) =>
        shift.SiteId == request.SiteId && shift.WorkerId == request.WorkerId &&
        shift.StartsAt == request.StartsAt && shift.EndsAt == request.EndsAt &&
        shift.Note == request.Note?.Trim();

    public static async Task<string?> ValidateShiftAsync(
        ShiftyDbContext db, Guid workspaceId, Guid siteId, Guid? workerId,
        DateTimeOffset startsAt, DateTimeOffset endsAt, Guid? excludeShiftId, CancellationToken ct)
    {
        startsAt = startsAt.ToUniversalTime();
        endsAt = endsAt.ToUniversalTime();
        if (endsAt - startsAt < TimeSpan.FromMinutes(1) || endsAt - startsAt > TimeSpan.FromHours(16))
            return "A shift must be between 1 minute and 16 hours long.";
        var site = await db.Sites.FirstOrDefaultAsync(item => item.Id == siteId && item.WorkspaceId == workspaceId, ct);
        if (site is null)
            return "Choose a site in this workspace.";
        if (workerId is null)
            return null;
        var worker = await db.Workers.FirstOrDefaultAsync(item => item.Id == workerId && item.WorkspaceId == workspaceId, ct);
        if (worker is null)
            return "Choose a team member in this workspace.";
        var conflict = await db.Shifts.AnyAsync(item =>
            item.WorkspaceId == workspaceId && item.WorkerId == workerId &&
            item.Id != excludeShiftId && item.Status != "cancelled" && item.Status != "needs-cover" &&
            item.StartsAt < endsAt && startsAt < item.EndsAt, ct);
        if (conflict)
            return $"{worker.Name} already has a shift during that time.";

        var unavailable = await db.Availability.AnyAsync(item =>
            item.WorkspaceId == workspaceId && item.WorkerId == workerId && !item.IsAvailable &&
            item.StartsAt < endsAt && startsAt < item.EndsAt, ct);
        return unavailable ? $"{worker.Name} is marked unavailable during that time." : null;
    }

    private static async Task<object[]> FindCandidatesAsync(
        ShiftyDbContext db, Guid workspaceId, CleaningShift shift, CancellationToken ct)
    {
        var site = await db.Sites.SingleAsync(item => item.Id == shift.SiteId && item.WorkspaceId == workspaceId, ct);
        var workers = await db.Workers.Where(item => item.WorkspaceId == workspaceId).OrderBy(item => item.Name).ToListAsync(ct);
        var candidates = new List<object>();
        foreach (var worker in workers.Where(item => item.Id != shift.WorkerId))
        {
            var validation = await ValidateShiftAsync(db, workspaceId, site.Id, worker.Id, shift.StartsAt, shift.EndsAt, shift.Id, ct);
            if (validation is null)
                candidates.Add(new { id = worker.Id, name = worker.Name });
        }
        return candidates.ToArray();
    }
}
