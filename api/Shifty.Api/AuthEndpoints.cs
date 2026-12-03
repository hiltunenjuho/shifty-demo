using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Shifty.Api;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this WebApplication app)
    {
        var auth = app.MapGroup("/api/auth");

        auth.MapPost("/register", async (
            RegisterRequest request,
            ShiftyDbContext db,
            IConfiguration configuration,
            CancellationToken cancellationToken) =>
        {
            var username = request.Username?.Trim().ToLowerInvariant() ?? "";
            if (!ApiHelpers.IsValidUsername(username))
                return Results.BadRequest(new { error = "Use 3–32 letters, numbers, dots, dashes or underscores for the username." });
            if (username is SeedData.DemoUsername or SeedData.DemoWorkerUsername)
                return Results.Conflict(new { error = "That username is reserved for the demo." });
            if (string.IsNullOrEmpty(request.Password) || request.Password.Length < 12)
                return Results.BadRequest(new { error = "Use a password with at least 12 characters." });
            if (await db.Users.AnyAsync(user => user.Username == username, cancellationToken))
                return Results.Conflict(new { error = "That username is already in use." });

            await using var transaction = db.Database.IsRelational()
                ? await db.Database.BeginTransactionAsync(cancellationToken)
                : null;
            Workspace workspace;
            string role;
            Guid? workerId = null;
            TeamInvite? invite = null;
            if (!string.IsNullOrWhiteSpace(request.InviteCode))
            {
                var code = request.InviteCode.Trim().ToUpperInvariant();
                invite = await db.Invites.FirstOrDefaultAsync(
                    item => item.Code == code && item.UsedAt == null && item.ExpiresAt > DateTimeOffset.UtcNow,
                    cancellationToken);
                if (invite is null)
                    return Results.BadRequest(new { error = "This team invite is invalid or has expired." });

                if (transaction is not null)
                {
                    await ApiHelpers.LockWorkspaceInTransactionAsync(db, invite.WorkspaceId, cancellationToken);
                    await db.Entry(invite).ReloadAsync(cancellationToken);
                    if (invite.UsedAt is not null || invite.ExpiresAt <= DateTimeOffset.UtcNow)
                        return Results.BadRequest(new { error = "This team invite is invalid or has expired." });
                }
                workspace = await db.Workspaces.SingleAsync(item => item.Id == invite.WorkspaceId, cancellationToken);
                role = "Worker";
                var worker = await db.Workers.FirstOrDefaultAsync(
                    item => item.WorkspaceId == workspace.Id &&
                            !db.Users.Any(user => user.WorkerId == item.Id),
                    cancellationToken);
                if (worker is null)
                {
                    worker = new Worker
                    {
                        Id = Guid.NewGuid(),
                        WorkspaceId = workspace.Id,
                        Name = $"Team member {username}",
                        SkillsJson = "[]",
                    };
                    db.Workers.Add(worker);
                }
                workerId = worker.Id;
                invite.UsedAt = DateTimeOffset.UtcNow;
            }
            else
            {
                var workspaceName = string.IsNullOrWhiteSpace(request.WorkspaceName)
                    ? $"{username}'s cleaning team"
                    : request.WorkspaceName.Trim();
                if (workspaceName.Length > 60)
                    return Results.BadRequest(new { error = "Workspace names must be 60 characters or fewer." });
                workspace = await SeedData.CreateWorkspaceAsync(db, username, workspaceName, cancellationToken);
                role = "Manager";
            }

            var user = new AppUser
            {
                Id = Guid.NewGuid(),
                WorkspaceId = workspace.Id,
                Username = username,
                PasswordHash = ApiHelpers.HashPassword(request.Password),
                Role = role,
                WorkerId = workerId,
                CreatedAt = DateTimeOffset.UtcNow,
            };
            db.Users.Add(user);
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                return Results.Conflict(new { error = "That username is already in use." });
            }
            if (transaction is not null)
                await transaction.CommitAsync(cancellationToken);
            return Results.Created("/api/me", CreateAuthResponse(user, workspace.Name, configuration));
        }).RequireRateLimiting("auth");

        auth.MapPost("/login", async (
            LoginRequest request,
            ShiftyDbContext db,
            IConfiguration configuration,
            CancellationToken cancellationToken) =>
        {
            var username = request.Username?.Trim().ToLowerInvariant() ?? "";
            var user = await db.Users.FirstOrDefaultAsync(item => item.Username == username, cancellationToken);
            if (user is null || string.IsNullOrEmpty(request.Password) || !ApiHelpers.VerifyPassword(request.Password, user.PasswordHash))
                return Results.Unauthorized();

            if (username is SeedData.DemoUsername or SeedData.DemoWorkerUsername)
            {
                await using var transaction = db.Database.IsRelational()
                    ? await db.Database.BeginTransactionAsync(cancellationToken)
                    : null;
                var guestName = $"guest-{Guid.NewGuid():N}";
                var guestWorkspace = await SeedData.CreateWorkspaceAsync(db, guestName, "Bright & Co. Cleaning", cancellationToken);
                var workerId = username == SeedData.DemoWorkerUsername
                    ? (await db.Workers.SingleAsync(item => item.WorkspaceId == guestWorkspace.Id &&
                        item.Name == SeedData.DemoWorkerName, cancellationToken)).Id
                    : (Guid?)null;
                var guest = new AppUser
                {
                    Id = Guid.NewGuid(),
                    WorkspaceId = guestWorkspace.Id,
                    Username = guestName,
                    PasswordHash = ApiHelpers.HashPassword(Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32))),
                    Role = workerId is null ? "Manager" : "Worker",
                    WorkerId = workerId,
                    CreatedAt = DateTimeOffset.UtcNow,
                };
                db.Users.Add(guest);
                await db.SaveChangesAsync(cancellationToken);
                if (transaction is not null)
                    await transaction.CommitAsync(cancellationToken);
                return Results.Ok(CreateAuthResponse(guest, guestWorkspace.Name, configuration));
            }

            var workspace = await db.Workspaces.SingleAsync(item => item.Id == user.WorkspaceId, cancellationToken);
            return Results.Ok(CreateAuthResponse(user, workspace.Name, configuration));
        }).RequireRateLimiting("auth");

        app.MapGet("/api/me", async (ClaimsPrincipal principal, ShiftyDbContext db, CancellationToken cancellationToken) =>
        {
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var workspace = await db.Workspaces.SingleAsync(item => item.Id == workspaceId, cancellationToken);
            return Results.Ok(new
            {
                username = ApiHelpers.Username(principal),
                role = principal.FindFirstValue(ClaimTypes.Role),
                workspaceName = workspace.Name,
                workerId = Guid.TryParse(principal.FindFirstValue("worker_id"), out var workerId) ? workerId : (Guid?)null,
            });
        }).RequireAuthorization();

        app.MapPost("/api/demo/switch-role", async (
            ClaimsPrincipal principal, ShiftyDbContext db, IConfiguration configuration, CancellationToken cancellationToken) =>
        {
            if (!ApiHelpers.IsGuest(principal))
                return Results.Forbid();
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var workspace = await db.Workspaces.SingleAsync(item => item.Id == workspaceId, cancellationToken);
            var userId = Guid.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var current = await db.Users.SingleAsync(item => item.Id == userId, cancellationToken);
            var switchToWorker = principal.IsInRole("Manager");
            var worker = switchToWorker
                ? await db.Workers.SingleAsync(item => item.WorkspaceId == workspaceId &&
                    item.Name == SeedData.DemoWorkerName, cancellationToken)
                : null;
            var roleUser = new AppUser
            {
                Id = current.Id,
                WorkspaceId = workspaceId,
                Username = current.Username,
                PasswordHash = current.PasswordHash,
                Role = switchToWorker ? "Worker" : "Manager",
                WorkerId = worker?.Id,
                CreatedAt = current.CreatedAt,
            };
            return Results.Ok(new AuthResponse(
                ApiHelpers.CreateToken(roleUser, workspace.Name, configuration),
                current.Username,
                roleUser.Role,
                workspace.Name,
                true,
                roleUser.WorkerId));
        }).RequireAuthorization();

        app.MapPost("/api/team/invites", async (
            ClaimsPrincipal principal,
            ShiftyDbContext db,
            CancellationToken cancellationToken) =>
        {
            if (ApiHelpers.IsGuest(principal))
                return Results.BadRequest(new { error = "Temporary demo workspaces cannot create team invites. Create an account to invite teammates." });
            var workspaceId = ApiHelpers.WorkspaceId(principal);
            var code = Convert.ToHexString(Guid.NewGuid().ToByteArray())[..8];
            var invite = new TeamInvite
            {
                Id = Guid.NewGuid(),
                WorkspaceId = workspaceId,
                Code = code,
                ExpiresAt = DateTimeOffset.UtcNow.AddDays(7),
            };
            db.Invites.Add(invite);
            await db.SaveChangesAsync(cancellationToken);
            await ApiHelpers.LogActivityAsync(db, workspaceId, ApiHelpers.Username(principal),
                "team.invite_created", "Created a single-use team invite that expires in seven days.", cancellationToken);
            return Results.Ok(new { code, expiresAt = invite.ExpiresAt, role = "Worker" });
        }).RequireAuthorization("ManagerOnly");
    }

    private static AuthResponse CreateAuthResponse(AppUser user, string workspaceName, IConfiguration configuration) =>
        new(ApiHelpers.CreateToken(user, workspaceName, configuration), user.Username, user.Role, workspaceName,
            user.Username == SeedData.DemoUsername || ApiHelpers.IsGuestUsername(user.Username), user.WorkerId);
}
