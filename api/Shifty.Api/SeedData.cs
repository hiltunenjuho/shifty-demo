using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace Shifty.Api;

public static class SeedData
{
    public const string DemoUsername = "demo";
    public const string DemoWorkerUsername = "demo-worker";
    public const string DemoPassword = "ShiftyDemo2026!";
    public const string DemoWorkerName = "Aino Laine";
    public const string DevelopmentUsername = "dev";
    public const string DevelopmentPassword = "ShiftyDev2026!";

    public static async Task InitializeAsync(ShiftyDbContext db, IWebHostEnvironment environment, CancellationToken cancellationToken)
    {
        await db.Database.EnsureCreatedAsync(cancellationToken);

        if (!await db.Users.AnyAsync(user => user.Username == DemoUsername, cancellationToken))
        {
            var workspace = await CreateWorkspaceAsync(db, DemoUsername, "Bright & Co. Cleaning", cancellationToken);
            db.Users.Add(new AppUser
            {
                Id = Guid.NewGuid(),
                WorkspaceId = workspace.Id,
                Username = DemoUsername,
                PasswordHash = ApiHelpers.HashPassword(DemoPassword),
                Role = "Manager",
                CreatedAt = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync(cancellationToken);
        }

        var demoManager = await db.Users.SingleAsync(user => user.Username == DemoUsername, cancellationToken);
        var demoWorker = await db.Users.SingleOrDefaultAsync(user => user.Username == DemoWorkerUsername, cancellationToken);
        if (demoWorker is not null &&
            (demoWorker.WorkspaceId != demoManager.WorkspaceId || demoWorker.Role != "Worker"))
            throw new InvalidOperationException("The reserved demo-worker username already belongs to another account. Resolve the conflict before starting the API.");

        if (demoWorker is null)
        {
            var worker = await db.Workers.SingleAsync(
                item => item.WorkspaceId == demoManager.WorkspaceId && item.Name == DemoWorkerName, cancellationToken);
            db.Users.Add(new AppUser
            {
                Id = Guid.NewGuid(),
                WorkspaceId = demoManager.WorkspaceId,
                Username = DemoWorkerUsername,
                PasswordHash = ApiHelpers.HashPassword(DemoPassword),
                Role = "Worker",
                WorkerId = worker.Id,
                CreatedAt = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync(cancellationToken);
        }

        if (environment.IsDevelopment() && !await db.Users.AnyAsync(user => user.Username == DevelopmentUsername, cancellationToken))
        {
            var workspace = await CreateWorkspaceAsync(db, DevelopmentUsername, "Local development workspace", cancellationToken);
            db.Users.Add(new AppUser
            {
                Id = Guid.NewGuid(),
                WorkspaceId = workspace.Id,
                Username = DevelopmentUsername,
                PasswordHash = ApiHelpers.HashPassword(DevelopmentPassword),
                Role = "Manager",
                CreatedAt = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync(cancellationToken);
        }
    }

    public static async Task<Workspace> CreateWorkspaceAsync(
        ShiftyDbContext db,
        string owner,
        string name,
        CancellationToken cancellationToken)
    {
        var workspace = new Workspace { Id = Guid.NewGuid(), Name = name, CreatedAt = DateTimeOffset.UtcNow };
        db.Workspaces.Add(workspace);
        await PopulateWorkspaceAsync(db, workspace, owner, cancellationToken);
        return workspace;
    }

    public static async Task PopulateWorkspaceAsync(
        ShiftyDbContext db, Workspace workspace, string owner, CancellationToken cancellationToken)
    {
        var workers = new[]
        {
            NewWorker(workspace.Id, "Aino Laine", ["Office care", "Floor care", "Eco products"]),
            NewWorker(workspace.Id, "Elias Korhonen", ["Office care", "Window care", "Floor care"]),
            NewWorker(workspace.Id, "Mila Virtanen", ["Home care", "Eco products", "Key holder"]),
            NewWorker(workspace.Id, "Noah Niemi", ["Office care", "Key holder", "Floor care"]),
            NewWorker(workspace.Id, "Lumi Salonen", ["Home care", "Window care", "Eco products"]),
        };
        db.Workers.AddRange(workers);

        var sites = new[]
        {
            new Site
            {
                Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Name = "Atelier North", Address = "Satamakatu 8, Helsinki",
                VisitNotes = "Use the staff entrance on the courtyard side.", ChecklistJson = JsonSerializer.Serialize(new[] { "Reception & glass", "Meeting rooms", "Kitchen surfaces", "Floor care" }),
                RequiredSkillsJson = JsonSerializer.Serialize(new[] { "Office care" }),
            },
            new Site
            {
                Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Name = "Linden House", Address = "Puutarhatie 14, Helsinki",
                VisitNotes = "Quiet hours begin at 18:00. Supplies are in the utility closet.", ChecklistJson = JsonSerializer.Serialize(new[] { "Living areas", "Kitchen & surfaces", "Bathrooms", "Vacuum & mop" }),
                RequiredSkillsJson = JsonSerializer.Serialize(new[] { "Home care" }),
            },
            new Site
            {
                Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Name = "Mosaic Studio", Address = "Kalevankatu 22, Helsinki",
                VisitNotes = "Alarm code is provided on arrival by the site contact (demo note).", ChecklistJson = JsonSerializer.Serialize(new[] { "Studio floors", "Worktops", "Glass partitions", "Waste & recycling" }),
                RequiredSkillsJson = JsonSerializer.Serialize(new[] { "Office care" }),
            },
        };
        db.Sites.AddRange(sites);

        var day = new DateTimeOffset(DateTime.UtcNow.Date, TimeSpan.Zero).AddDays(1);
        var shifts = new[]
        {
            NewShift(workspace.Id, workers[0].Id, sites[0], day.AddHours(6), day.AddHours(8), "planned"),
            NewShift(workspace.Id, workers[1].Id, sites[2], day.AddHours(8), day.AddHours(10), "planned"),
            NewShift(workspace.Id, workers[2].Id, sites[1], day.AddDays(1).AddHours(7), day.AddDays(1).AddHours(9), "planned"),
            NewShift(workspace.Id, workers[3].Id, sites[0], day.AddDays(2).AddHours(6), day.AddDays(2).AddHours(8), "planned"),
            NewShift(workspace.Id, workers[4].Id, sites[1], day.AddDays(3).AddHours(7), day.AddDays(3).AddHours(9), "planned"),
            NewShift(workspace.Id, workers[0].Id, sites[2], day.AddDays(4).AddHours(8), day.AddDays(4).AddHours(10), "planned"),
            NewShift(workspace.Id, workers[1].Id, sites[0], day.AddDays(5).AddHours(6), day.AddDays(5).AddHours(8), "planned"),
        };
        db.Shifts.AddRange(shifts);
        db.Notifications.Add(new AppNotification
        {
            Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Title = "A fresh week, ready to plan",
            Detail = "Your sample schedule is set up. Try creating a shift or mark a team member unavailable.",
            CreatedAt = DateTimeOffset.UtcNow,
        });
        db.Activity.Add(new ActivityEntry
        {
            Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Actor = owner,
            Action = "workspace.created", Detail = "Created a fictional cleaning workspace.", CreatedAt = DateTimeOffset.UtcNow,
        });
        await db.SaveChangesAsync(cancellationToken);
    }

    private static Worker NewWorker(Guid workspaceId, string name, string[] skills) => new()
    {
        Id = Guid.NewGuid(),
        WorkspaceId = workspaceId,
        Name = name,
        SkillsJson = JsonSerializer.Serialize(skills),
    };

    private static CleaningShift NewShift(
        Guid workspaceId,
        Guid workerId,
        Site site,
        DateTimeOffset startsAt,
        DateTimeOffset endsAt,
        string status) => new()
    {
        Id = Guid.NewGuid(),
        WorkspaceId = workspaceId,
        WorkerId = workerId,
        SiteId = site.Id,
        StartsAt = startsAt,
        EndsAt = endsAt,
        Status = status,
        Note = null,
        ChecklistJson = JsonSerializer.Serialize(ApiHelpers.DeserializeStrings(site.ChecklistJson)
            .Select((title, index) => new ChecklistItem($"{site.Id:N}-{index}", title, false))),
    };

    public sealed record ChecklistItem(string Id, string Title, bool Done);
}
