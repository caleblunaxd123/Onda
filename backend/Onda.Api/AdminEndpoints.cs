using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.OutputCaching;
using Onda.Application;
namespace Onda.Api;

public sealed record BlockStationBody(Guid? StationId, string? StreamUrl, string? Homepage, string? Reason);

/// <summary>
/// Administrator operations, authorized by the X-Admin-Key header. The key comes from configuration (Admin__ApiKey),
/// never from the repository; without a key of at least 32 characters every admin route answers 404.
/// </summary>
public static class AdminEndpoints
{
    public const string HeaderName = "X-Admin-Key";
    public const string CatalogCacheTag = "catalog";
    public const int MinimumKeyLength = 32;

    public static void MapAdmin(this RouteGroupBuilder api, IConfiguration configuration)
    {
        var admin = api.MapGroup("/admin").RequireRateLimiting("admin")
            .AddEndpointFilter(async (context, next) => Authorized(context.HttpContext, configuration) is { } failure ? failure : await next(context));
        admin.MapGet("/blocked-stations", async (IStationBlocks blocks, CancellationToken ct) => Results.Ok(new { items = await blocks.ListAsync(ct) }));
        admin.MapPost("/blocked-stations", async (BlockStationBody body, IStationBlocks blocks, IOutputCacheStore output, CancellationToken ct) =>
        {
            var (result, error) = await blocks.BlockAsync(new(body.StationId, body.StreamUrl, body.Homepage, body.Reason), ct);
            if (result is null) return error switch
            {
                BlockError.Duplicate => Results.Problem("Ya existe un bloqueo idéntico.", statusCode: 409),
                BlockError.InvalidReason => Results.Problem("Indica el motivo del bloqueo (3 a 500 caracteres).", statusCode: 400),
                BlockError.InvalidStreamUrl => Results.Problem("streamUrl debe ser una URL http(s) absoluta.", statusCode: 400),
                BlockError.InvalidHomepage => Results.Problem("homepage debe ser la URL del sitio de la emisora.", statusCode: 400),
                _ => Results.Problem("Indica stationId, streamUrl u homepage.", statusCode: 400),
            };
            await output.EvictByTagAsync(CatalogCacheTag, ct);
            return Results.Created($"/api/v1/admin/blocked-stations/{result.Rule.Id}", result);
        });
        admin.MapDelete("/blocked-stations/{id:int}", async (int id, IStationBlocks blocks, IOutputCacheStore output, CancellationToken ct) =>
        {
            var result = await blocks.UnblockAsync(id, ct);
            if (result is null) return Results.NotFound();
            await output.EvictByTagAsync(CatalogCacheTag, ct);
            return Results.Ok(result);
        });
        admin.MapGet("/reports", async (bool? priority, int? limit, IStationReports reports, CancellationToken ct) =>
            Results.Ok(new { items = await reports.ListAsync(priority ?? false, limit ?? 50, ct) }));
    }

    private static IResult? Authorized(HttpContext context, IConfiguration configuration)
    {
        context.Response.Headers.CacheControl = "no-store";
        var expected = configuration["Admin:ApiKey"];
        if (string.IsNullOrEmpty(expected) || expected.Length < MinimumKeyLength) return Results.NotFound();
        var supplied = context.Request.Headers[HeaderName].ToString();
        var a = Encoding.UTF8.GetBytes(supplied);
        var b = Encoding.UTF8.GetBytes(expected);
        return a.Length == b.Length && CryptographicOperations.FixedTimeEquals(a, b) ? null : Results.Unauthorized();
    }
}
