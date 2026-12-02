using Microsoft.EntityFrameworkCore;

namespace Shifty.Api;

public sealed class GuestCleanupService(IServiceScopeFactory scopeFactory, ILogger<GuestCleanupService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        do
        {
            try
            {
                await using var scope = scopeFactory.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<ShiftyDbContext>();
                var cutoff = DateTimeOffset.UtcNow.AddHours(-24);
                var candidates = await db.Users
                    .Where(user => user.Username.StartsWith("guest-") && user.Username.Length == 38 && user.CreatedAt < cutoff)
                    .Select(user => new { user.Username, user.WorkspaceId }).ToListAsync(stoppingToken);
                var workspaceIds = candidates.Where(user => ApiHelpers.IsGuestUsername(user.Username))
                    .Select(user => user.WorkspaceId).ToList();
                if (workspaceIds.Count > 0)
                {
                    await using var transaction = db.Database.IsRelational()
                        ? await db.Database.BeginTransactionAsync(stoppingToken)
                        : null;
                    db.Activity.RemoveRange(db.Activity.Where(item => workspaceIds.Contains(item.WorkspaceId)));
                    db.Notifications.RemoveRange(db.Notifications.Where(item => workspaceIds.Contains(item.WorkspaceId)));
                    db.Availability.RemoveRange(db.Availability.Where(item => workspaceIds.Contains(item.WorkspaceId)));
                    db.Shifts.RemoveRange(db.Shifts.Where(item => workspaceIds.Contains(item.WorkspaceId)));
                    db.Sites.RemoveRange(db.Sites.Where(item => workspaceIds.Contains(item.WorkspaceId)));
                    db.Workers.RemoveRange(db.Workers.Where(item => workspaceIds.Contains(item.WorkspaceId)));
                    db.Invites.RemoveRange(db.Invites.Where(item => workspaceIds.Contains(item.WorkspaceId)));
                    db.Users.RemoveRange(db.Users.Where(item => workspaceIds.Contains(item.WorkspaceId)));
                    db.Workspaces.RemoveRange(db.Workspaces.Where(item => workspaceIds.Contains(item.Id)));
                    await db.SaveChangesAsync(stoppingToken);
                    if (transaction is not null)
                        await transaction.CommitAsync(stoppingToken);
                }
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                logger.LogError(exception, "Failed to clean up expired demo workspaces.");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
