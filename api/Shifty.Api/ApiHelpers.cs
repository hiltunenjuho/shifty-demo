using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.IdentityModel.Tokens;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Shifty.Api;

public static partial class ApiHelpers
{
    public static Guid WorkspaceId(ClaimsPrincipal principal) =>
        Guid.TryParse(principal.FindFirstValue("workspace"), out var id)
            ? id
            : throw new UnauthorizedAccessException("The authenticated account has no workspace.");

    public static string Username(ClaimsPrincipal principal) =>
        principal.Identity?.Name ?? throw new UnauthorizedAccessException("The account name is missing.");

    public static bool IsGuest(ClaimsPrincipal principal) =>
        IsGuestUsername(Username(principal));

    public static bool IsGuestUsername(string username) =>
        username.StartsWith("guest-", StringComparison.Ordinal) &&
        Guid.TryParseExact(username.AsSpan(6), "N", out _);

    public static string HashPassword(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 310_000, HashAlgorithmName.SHA256, 32);
        return $"{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
    }

    public static bool VerifyPassword(string password, string stored)
    {
        var parts = stored.Split('.', 2);
        if (parts.Length != 2)
            return false;

        try
        {
            var salt = Convert.FromBase64String(parts[0]);
            var expected = Convert.FromBase64String(parts[1]);
            var actual = Rfc2898DeriveBytes.Pbkdf2(password, salt, 310_000, HashAlgorithmName.SHA256, expected.Length);
            return CryptographicOperations.FixedTimeEquals(actual, expected);
        }
        catch (FormatException)
        {
            return false;
        }
    }

    public static string CreateToken(AppUser user, string workspaceName, IConfiguration configuration)
    {
        var secret = configuration["JWT_SECRET"] ?? "local-only-shifty-signing-key-change-me-123456";
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.Username),
            new(ClaimTypes.Role, user.Role),
            new("workspace", user.WorkspaceId.ToString()),
            new("workspace_name", workspaceName),
        };
        if (user.WorkerId is not null)
            claims.Add(new Claim("worker_id", user.WorkerId.Value.ToString()));

        var token = new System.IdentityModel.Tokens.Jwt.JwtSecurityToken(
            issuer: "shifty-api",
            audience: "shifty-web",
            claims: claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));

        return new System.IdentityModel.Tokens.Jwt.JwtSecurityTokenHandler().WriteToken(token);
    }

    public static bool IsValidUsername(string username) => UsernamePattern().IsMatch(username);

    public static async Task<IDbContextTransaction?> LockWorkspaceAsync(ShiftyDbContext db, Guid workspaceId, CancellationToken ct)
    {
        if (!db.Database.IsRelational())
            return null;
        var transaction = await db.Database.BeginTransactionAsync(ct);
        try
        {
            await LockWorkspaceInTransactionAsync(db, workspaceId, ct);
            return transaction;
        }
        catch
        {
            await transaction.DisposeAsync();
            throw;
        }
    }

    public static Task<int> LockWorkspaceInTransactionAsync(ShiftyDbContext db, Guid workspaceId, CancellationToken ct) =>
        db.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT pg_advisory_xact_lock(hashtextextended({workspaceId.ToString()}, 0))", ct);

    public static async Task LogActivityAsync(
        ShiftyDbContext db,
        Guid workspaceId,
        string actor,
        string action,
        string detail,
        CancellationToken cancellationToken)
    {
        db.Activity.Add(new ActivityEntry
        {
            Id = Guid.NewGuid(),
            WorkspaceId = workspaceId,
            Actor = actor,
            Action = action,
            Detail = detail,
            CreatedAt = DateTimeOffset.UtcNow,
        });
        await db.SaveChangesAsync(cancellationToken);
    }

    public static string[] DeserializeStrings(string json)
    {
        try
        {
            return JsonSerializer.Deserialize<string[]>(json) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    [GeneratedRegex("^[a-zA-Z0-9._-]{3,32}$", RegexOptions.CultureInvariant)]
    private static partial Regex UsernamePattern();
}
