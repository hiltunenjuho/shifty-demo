using Microsoft.EntityFrameworkCore;

namespace Shifty.Api;

public sealed class Workspace
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public sealed class AppUser
{
    public Guid Id { get; set; }
    public Guid WorkspaceId { get; set; }
    public required string Username { get; set; }
    public required string PasswordHash { get; set; }
    public required string Role { get; set; }
    public Guid? WorkerId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public sealed class Worker
{
    public Guid Id { get; set; }
    public Guid WorkspaceId { get; set; }
    public required string Name { get; set; }
}

public sealed class Site
{
    public Guid Id { get; set; }
    public Guid WorkspaceId { get; set; }
    public required string Name { get; set; }
    public required string Address { get; set; }
    public required string VisitNotes { get; set; }
    public required string ChecklistJson { get; set; }
    public string Area { get; set; } = "Keskusta";
    public double Latitude { get; set; } = 60.1699;
    public double Longitude { get; set; } = 24.9384;
}

public sealed class CleaningShift
{
    public Guid Id { get; set; }
    public Guid WorkspaceId { get; set; }
    public Guid? WorkerId { get; set; }
    public Guid SiteId { get; set; }
    public DateTimeOffset StartsAt { get; set; }
    public DateTimeOffset EndsAt { get; set; }
    public required string Status { get; set; }
    public string? Note { get; set; }
    public string? RecurrenceGroup { get; set; }
    public required string ChecklistJson { get; set; }
    public DateTimeOffset? ClockedInAt { get; set; }
    public DateTimeOffset? ClockedOutAt { get; set; }
    public string Kind { get; set; } = "work";
}

public sealed class Availability
{
    public Guid Id { get; set; }
    public Guid WorkspaceId { get; set; }
    public Guid WorkerId { get; set; }
    public DateTimeOffset StartsAt { get; set; }
    public DateTimeOffset EndsAt { get; set; }
    public bool IsAvailable { get; set; }
    public required string Label { get; set; }
}

public sealed class AppNotification
{
    public Guid Id { get; set; }
    public Guid WorkspaceId { get; set; }
    public required string Title { get; set; }
    public required string Detail { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? ReadAt { get; set; }
}

public sealed class ActivityEntry
{
    public Guid Id { get; set; }
    public Guid WorkspaceId { get; set; }
    public required string Actor { get; set; }
    public required string Action { get; set; }
    public required string Detail { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public sealed class TeamInvite
{
    public Guid Id { get; set; }
    public Guid WorkspaceId { get; set; }
    public required string Code { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
}

public sealed class ShiftyDbContext(DbContextOptions<ShiftyDbContext> options) : DbContext(options)
{
    public DbSet<Workspace> Workspaces => Set<Workspace>();
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Worker> Workers => Set<Worker>();
    public DbSet<Site> Sites => Set<Site>();
    public DbSet<CleaningShift> Shifts => Set<CleaningShift>();
    public DbSet<Availability> Availability => Set<Availability>();
    public DbSet<AppNotification> Notifications => Set<AppNotification>();
    public DbSet<ActivityEntry> Activity => Set<ActivityEntry>();
    public DbSet<TeamInvite> Invites => Set<TeamInvite>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AppUser>().HasIndex(user => user.Username).IsUnique();
        modelBuilder.Entity<TeamInvite>().HasIndex(invite => invite.Code).IsUnique();
        modelBuilder.Entity<CleaningShift>().HasIndex(shift => new { shift.WorkspaceId, shift.StartsAt });
    }
}

public sealed record RegisterRequest(string Username, string Password, string? InviteCode, string? WorkspaceName);
public sealed record LoginRequest(string Username, string Password);
public sealed record AuthResponse(string Token, string Username, string Role, string WorkspaceName, bool IsDemo, Guid? WorkerId);
public sealed record WorkerRequest(string Name);
public sealed record SiteRequest(
    string Name, string Address, string VisitNotes, string[] Checklist,
    string? Area = null, double? Latitude = null, double? Longitude = null);
public sealed record ShiftRequest(Guid SiteId, Guid? WorkerId, DateTimeOffset StartsAt, DateTimeOffset EndsAt, string? Note, Guid? ClientRequestId = null);
public sealed record RecurringShiftRequest(Guid SiteId, Guid? WorkerId, DateTimeOffset StartsAt, DateTimeOffset EndsAt, int Weeks, string? Note, Guid? ClientRequestId = null, string? TimeZone = null);
public sealed record ReassignRequest(Guid WorkerId);
public sealed record AvailabilityRequest(Guid WorkerId, DateTimeOffset StartsAt, DateTimeOffset EndsAt, bool IsAvailable, string Label);
public sealed record ClockRequest(string Action);
public sealed record ChecklistRequest(string ItemId, bool Done);
public sealed record AssistantRequest(string Message, string? Mode = null);
public sealed record AssistantSuggestion(
    Guid WorkerId, Guid SiteId, DateTimeOffset StartsAt, DateTimeOffset EndsAt, string Reason,
    string? PlanMode = null, Guid? ShiftId = null, double TravelKmImprovement = 0,
    int TravelMinutesImprovement = 0, int LunchMinutes = 30);
public sealed record AssistantApplyRequest(AssistantSuggestion[] Suggestions);
public sealed record AssistantResponse(
    string Reply, IReadOnlyList<AssistantSuggestion> Suggestions, bool RequiresApproval,
    string? Mode = null);
public sealed record AssistantScenarioRequest(
    string ScenarioId, DateTimeOffset? StartsAt, DateTimeOffset? EndsAt);
public sealed record AssistantScenarioResult(
    string Action, Guid? ShiftId, Guid SiteId, Guid WorkerId,
    DateTimeOffset StartsAt, DateTimeOffset EndsAt, string Reason, bool UsedFallback);
public sealed record WorkerRequestEntry(string Type, Guid? ShiftId, DateTimeOffset? StartsAt, DateTimeOffset? EndsAt, string Note);
