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

    private static readonly SiteSeed[] SiteSeeds =
    [
        new("Atelier North", "Satamakatu 8, Helsinki", "Katajanokka", 60.1658, 24.9586),
        new("Linden House", "Puutarhatie 14, Helsinki", "Kallio", 60.1832, 24.9506),
        new("Mosaic Studio", "Kalevankatu 22, Helsinki", "Kamppi", 60.1664, 24.9328),
        new("Harbour Offices", "Kanavaranta 9, Helsinki", "Kruununhaka", 60.1694, 24.9607),
        new("Aurora Clinic", "Topeliuksenkatu 18, Helsinki", "Taka-Töölö", 60.1811, 24.9215),
        new("Northlight Apartments", "Mäkelänkatu 31, Helsinki", "Vallila", 60.1945, 24.9469),
        new("Sisu Bakery", "Tehtaankatu 16, Helsinki", "Punavuori", 60.1590, 24.9475),
        new("Meridian Hub", "Pasilankatu 4, Helsinki", "Pasila", 60.1992, 24.9371),
        new("Seabird House", "Hietalahdenkatu 12, Helsinki", "Bulevardi", 60.1609, 24.9284),
        new("Kulta Dental", "Mannerheimintie 42, Helsinki", "Töölö", 60.1738, 24.9254),
        new("Pine & Paper", "Hämeentie 55, Helsinki", "Sörnäinen", 60.1876, 24.9631),
        new("Willow Co-working", "Lautatarhankatu 6, Helsinki", "Länsisatama", 60.1535, 24.8992),
    ];

    public static async Task InitializeAsync(
        ShiftyDbContext db, IWebHostEnvironment environment, CancellationToken cancellationToken)
    {
        await db.Database.EnsureCreatedAsync(cancellationToken);

        if (!await db.Users.AnyAsync(user => user.Username == DemoUsername, cancellationToken))
        {
            var workspace = await CreateWorkspaceAsync(db, DemoUsername, "Juhon Siivousyritys", cancellationToken);
            db.Users.Add(new AppUser
            {
                Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Username = DemoUsername,
                PasswordHash = ApiHelpers.HashPassword(DemoPassword), Role = "Manager",
                CreatedAt = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync(cancellationToken);
        }

        var demoManager = await db.Users.SingleAsync(user => user.Username == DemoUsername, cancellationToken);
        var demoWorkspace = await db.Workspaces.SingleAsync(item => item.Id == demoManager.WorkspaceId, cancellationToken);
        if (demoWorkspace.Name != "Juhon Siivousyritys")
        {
            demoWorkspace.Name = "Juhon Siivousyritys";
            await db.SaveChangesAsync(cancellationToken);
        }

        var demoWorker = await db.Users.SingleOrDefaultAsync(user => user.Username == DemoWorkerUsername, cancellationToken);
        if (demoWorker is not null &&
            (demoWorker.WorkspaceId != demoManager.WorkspaceId || demoWorker.Role != "Worker"))
            throw new InvalidOperationException("The reserved demo-worker username belongs to another account.");

        if (demoWorker is null)
        {
            var worker = await db.Workers.SingleAsync(item =>
                item.WorkspaceId == demoManager.WorkspaceId && item.Name == DemoWorkerName, cancellationToken);
            db.Users.Add(new AppUser
            {
                Id = Guid.NewGuid(), WorkspaceId = demoManager.WorkspaceId, Username = DemoWorkerUsername,
                PasswordHash = ApiHelpers.HashPassword(DemoPassword), Role = "Worker", WorkerId = worker.Id,
                CreatedAt = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync(cancellationToken);
        }

        if (environment.IsDevelopment() &&
            !await db.Users.AnyAsync(user => user.Username == DevelopmentUsername, cancellationToken))
        {
            var workspace = await CreateWorkspaceAsync(db, DevelopmentUsername, "Local development workspace", cancellationToken);
            db.Users.Add(new AppUser
            {
                Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Username = DevelopmentUsername,
                PasswordHash = ApiHelpers.HashPassword(DevelopmentPassword), Role = "Manager",
                CreatedAt = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync(cancellationToken);
        }
    }

    public static async Task<Workspace> CreateWorkspaceAsync(
        ShiftyDbContext db, string owner, string name, CancellationToken cancellationToken)
    {
        var workspace = new Workspace { Id = Guid.NewGuid(), Name = name, CreatedAt = DateTimeOffset.UtcNow };
        db.Workspaces.Add(workspace);
        await PopulateWorkspaceAsync(db, workspace, owner, cancellationToken);
        return workspace;
    }

    public static async Task PopulateWorkspaceAsync(
        ShiftyDbContext db, Workspace workspace, string owner, CancellationToken cancellationToken)
    {
        var existingWorkers = await db.Workers
            .Where(item => item.WorkspaceId == workspace.Id).ToListAsync(cancellationToken);
        var workerNames = new[]
        {
            "Aino Laine", "Elias Korhonen", "Mila Virtanen", "Noah Niemi", "Lumi Salonen",
        };
        var workers = workerNames.Select(name =>
            existingWorkers.FirstOrDefault(item => item.Name == name) ?? NewWorker(workspace.Id, name)).ToArray();
        foreach (var worker in workers.Where(item => !existingWorkers.Contains(item)))
            db.Workers.Add(worker);

        var sites = SiteSeeds.Select((seed, index) => new Site
        {
            Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Name = seed.Name, Address = seed.Address,
            Area = seed.Area, Latitude = seed.Latitude, Longitude = seed.Longitude,
            VisitNotes = index switch
            {
                0 => "Use the staff entrance on the courtyard side.",
                1 => "Quiet hours begin at 18:00. Supplies are in the utility closet.",
                2 => "Alarm instructions are waiting with the site contact.",
                _ => $"Fictional {seed.Area} site. Keys are collected from the local service box.",
            },
            ChecklistJson = JsonSerializer.Serialize(new[]
            {
                "Reception & touchpoints", "Kitchen and restrooms", "Floors", "Waste & recycling",
            }),
        }).ToArray();
        db.Sites.AddRange(sites);

        var today = new DateTimeOffset(DateTime.UtcNow.Date, TimeSpan.Zero);
        var week = today.AddDays(1 - (int)today.DayOfWeek);
        if ((int)today.DayOfWeek == 0)
            week = today.AddDays(1);
        if (week <= today)
            week = week.AddDays(7);

        var shifts = new List<CleaningShift>();
        for (var day = 0; day < 5; day++)
        {
            var date = week.AddDays(day);
            for (var workerIndex = 0; workerIndex < workers.Length; workerIndex++)
            {
                var worker = workers[workerIndex];
                var isAinoAbsent = workerIndex == 0 && day >= 2;
                if (isAinoAbsent)
                    continue;

                var reservedScenarioCover = workerIndex == 3 && day == 0;
                var visitCount = reservedScenarioCover ? 4 : (workerIndex + day) % 3 == 0 ? 4 : 5;
                var cursor = date.AddHours(reservedScenarioCover ? 11 : 7 + workerIndex % 2);
                for (var visit = 0; visit < visitCount; visit++)
                {
                    var siteIndex = (workerIndex * 2 + day * 3 + visit * 5) % sites.Length;
                    var durationHours = visit == visitCount - 1 && (workerIndex + day) % 2 == 0 ? 1 : 1.5;
                    var site = sites[siteIndex];
                    var covered = day >= 2 && visit == workerIndex % visitCount;
                    shifts.Add(NewShift(workspace.Id, worker.Id, site, cursor, cursor.AddHours(durationHours),
                        covered ? "covered-absence" : "planned",
                        covered ? $"Covered absence: originally assigned to Aino Laine. {site.Area} route cluster." : null));

                    var nextSiteIndex = (siteIndex + 5) % sites.Length;
                    var travelMinutes = GetTravelMinutes(site, sites[nextSiteIndex]);
                    cursor = cursor.AddHours(durationHours).AddMinutes(travelMinutes);
                    if (visit == 1)
                    {
                        shifts.Add(NewShift(workspace.Id, worker.Id, site, cursor, cursor.AddMinutes(30),
                            "planned", "Lunch break — protected 30 minutes.", "lunch"));
                        cursor = cursor.AddMinutes(45);
                    }
                }
            }
        }

        db.Shifts.AddRange(shifts);
        db.Availability.Add(new Availability
        {
            Id = Guid.NewGuid(), WorkspaceId = workspace.Id, WorkerId = workers[0].Id,
            StartsAt = week.AddDays(2), EndsAt = week.AddDays(5).AddHours(23.999),
            IsAvailable = false, Label = "Sick leave — routes covered",
        });
        db.Notifications.Add(new AppNotification
        {
            Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Title = "Aino's absence is covered",
            Detail = "Aino is unavailable Wednesday–Friday. Her routes are already assigned without gaps or overtime.",
            CreatedAt = DateTimeOffset.UtcNow,
        });
        db.Activity.Add(new ActivityEntry
        {
            Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Actor = owner,
            Action = "workspace.created", Detail = "Created a fictional route-based cleaning workspace.",
            CreatedAt = DateTimeOffset.UtcNow,
        });
        db.Activity.Add(new ActivityEntry
        {
            Id = Guid.NewGuid(), WorkspaceId = workspace.Id, Actor = owner,
            Action = "schedule.absence_covered",
            Detail = "Covered Aino Laine's absence while preserving lunches and compact travel routes.",
            CreatedAt = DateTimeOffset.UtcNow,
        });
        await db.SaveChangesAsync(cancellationToken);
    }

    public static (double Kilometres, int Minutes) GetTravel(Site from, Site to)
    {
        const double earthRadiusKm = 6371;
        var latitudeDelta = DegreesToRadians(to.Latitude - from.Latitude);
        var longitudeDelta = DegreesToRadians(to.Longitude - from.Longitude);
        var a = Math.Sin(latitudeDelta / 2) * Math.Sin(latitudeDelta / 2) +
            Math.Cos(DegreesToRadians(from.Latitude)) * Math.Cos(DegreesToRadians(to.Latitude)) *
            Math.Sin(longitudeDelta / 2) * Math.Sin(longitudeDelta / 2);
        var kilometres = 2 * earthRadiusKm * Math.Asin(Math.Sqrt(a)) * 1.28;
        var minutes = Math.Max(6, (int)Math.Ceiling(kilometres / 24 * 60) + 2);
        return (Math.Round(kilometres, 1), minutes);
    }

    public static int GetTravelMinutes(Site from, Site to) => GetTravel(from, to).Minutes;

    private static double DegreesToRadians(double value) => value * Math.PI / 180;

    private static Worker NewWorker(Guid workspaceId, string name) => new()
    {
        Id = Guid.NewGuid(), WorkspaceId = workspaceId, Name = name,
    };

    private static CleaningShift NewShift(
        Guid workspaceId, Guid workerId, Site site, DateTimeOffset startsAt, DateTimeOffset endsAt,
        string status = "planned", string? note = null, string kind = "work") => new()
    {
        Id = Guid.NewGuid(), WorkspaceId = workspaceId, WorkerId = workerId, SiteId = site.Id,
        StartsAt = startsAt, EndsAt = endsAt, Status = status, Note = note, Kind = kind,
        ChecklistJson = JsonSerializer.Serialize(ApiHelpers.DeserializeStrings(site.ChecklistJson)
            .Select((title, index) => new ChecklistItem($"{site.Id:N}-{index}", title, false))),
    };

    public sealed record ChecklistItem(string Id, string Title, bool Done);
    private sealed record SiteSeed(
        string Name, string Address, string Area, double Latitude, double Longitude);
}
