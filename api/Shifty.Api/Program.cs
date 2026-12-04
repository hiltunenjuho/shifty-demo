using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using Shifty.Api;

var builder = WebApplication.CreateBuilder(args);
var renderPort = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(renderPort))
    builder.WebHost.UseUrls($"http://0.0.0.0:{renderPort}");
var connectionUrl = Environment.GetEnvironmentVariable("DATABASE_URL");
if (builder.Environment.IsProduction() && string.IsNullOrWhiteSpace(connectionUrl))
    throw new InvalidOperationException("Set DATABASE_URL to a PostgreSQL connection in production.");
if (!string.IsNullOrWhiteSpace(connectionUrl))
{
    var postgres = CreatePostgresConnectionString(connectionUrl, builder.Environment.IsProduction());
    builder.Services.AddDbContext<ShiftyDbContext>(options => options.UseNpgsql(postgres));
}
else
{
    builder.Services.AddDbContext<ShiftyDbContext>(options => options.UseInMemoryDatabase("shifty-development"));
}

static string CreatePostgresConnectionString(string value, bool requireSsl)
{
    NpgsqlConnectionStringBuilder postgres;
    if (Uri.TryCreate(value, UriKind.Absolute, out var uri) &&
        (uri.Scheme.Equals("postgres", StringComparison.OrdinalIgnoreCase) ||
         uri.Scheme.Equals("postgresql", StringComparison.OrdinalIgnoreCase)))
    {
        var credentials = Uri.UnescapeDataString(uri.UserInfo).Split(':', 2);
        postgres = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort ? 5432 : uri.Port,
            Username = credentials[0],
            Password = credentials.Length > 1 ? credentials[1] : "",
            Database = Uri.UnescapeDataString(uri.AbsolutePath.Trim('/')),
        };
    }
    else
    {
        postgres = new NpgsqlConnectionStringBuilder(value);
    }

    if (requireSsl)
        postgres.SslMode = SslMode.VerifyFull;
    return postgres.ConnectionString;
}

var configuredJwtSecret = builder.Configuration["JWT_SECRET"];
if (builder.Environment.IsProduction() && (string.IsNullOrWhiteSpace(configuredJwtSecret) || configuredJwtSecret.Length < 32))
    throw new InvalidOperationException("Set JWT_SECRET to a random secret of at least 32 characters.");
var jwtSecret = configuredJwtSecret ?? "local-only-shifty-signing-key-change-me-123456";

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = "shifty-api",
            ValidateAudience = true,
            ValidAudience = "shifty-web",
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ValidateLifetime = true,
            NameClaimType = System.Security.Claims.ClaimTypes.Name,
            RoleClaimType = System.Security.Claims.ClaimTypes.Role,
            ClockSkew = TimeSpan.FromSeconds(30),
        };
    });

builder.Services.AddAuthorization(options =>
    options.AddPolicy("ManagerOnly", policy => policy.RequireRole("Manager")));
builder.Services.AddHostedService<GuestCleanupService>();
builder.Services.AddHttpClient("llm", client => client.Timeout = TimeSpan.FromSeconds(35));
builder.Services.AddCors(options =>
{
    var origins = (builder.Configuration["ALLOWED_ORIGINS"] ?? "http://localhost:5173,http://127.0.0.1:5173")
        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    options.AddDefaultPolicy(policy => policy
        .WithOrigins(origins)
        .AllowAnyHeader()
        .AllowAnyMethod());
});
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("auth", limiter =>
    {
        limiter.PermitLimit = 12;
        limiter.Window = TimeSpan.FromMinutes(1);
        limiter.QueueLimit = 0;
        limiter.AutoReplenishment = true;
    });
    options.AddFixedWindowLimiter("assistant", limiter =>
    {
        limiter.PermitLimit = 8;
        limiter.Window = TimeSpan.FromMinutes(1);
        limiter.QueueLimit = 0;
        limiter.AutoReplenishment = true;
    });
});

var app = builder.Build();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.MapAuthEndpoints();
app.MapOperationsEndpoints();
app.MapAssistantEndpoints();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ShiftyDbContext>();
    if (db.Database.IsNpgsql())
    {
        await db.Database.EnsureCreatedAsync();
        await db.Database.ExecuteSqlRawAsync("""
            ALTER TABLE "Sites" ADD COLUMN IF NOT EXISTS "Area" text NOT NULL DEFAULT 'Keskusta';
            ALTER TABLE "Sites" ADD COLUMN IF NOT EXISTS "Latitude" double precision NOT NULL DEFAULT 60.1699;
            ALTER TABLE "Sites" ADD COLUMN IF NOT EXISTS "Longitude" double precision NOT NULL DEFAULT 24.9384;
            ALTER TABLE "Shifts" ADD COLUMN IF NOT EXISTS "Kind" text NOT NULL DEFAULT 'work';
            """);
    }
    await SeedData.InitializeAsync(db, app.Environment, CancellationToken.None);
}

app.Run();
