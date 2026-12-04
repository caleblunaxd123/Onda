using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Onda.Application;
using Onda.Domain;
namespace Onda.Infrastructure;

/// <summary>
/// Withdrawal rules managed by the administrator. Changes apply to the stored catalog at once and flush in-memory
/// caches; the API also evicts its HTTP output cache so listings stop showing a withdrawn station immediately.
/// </summary>
public sealed class StationBlockService(OndaDbContext db, CatalogStore store, IMemoryCache cache, TimeProvider clock,
    ILogger<StationBlockService> logger) : IStationBlocks
{
    public async Task<IReadOnlyList<BlockRule>> ListAsync(CancellationToken ct) =>
        (await db.BlockedStations.AsNoTracking().OrderByDescending(b => b.CreatedAt).ToListAsync(ct)).Select(BlockRule.From).ToList();

    public async Task<(BlockResult? Result, BlockError Error)> BlockAsync(BlockRequest request, CancellationToken ct)
    {
        var reason = Text.CleanName(request.Reason, 500);
        if (reason.Length < 3) return (null, BlockError.InvalidReason);
        string? stream = null, homepage = null;
        if (!string.IsNullOrWhiteSpace(request.StreamUrl))
        {
            stream = BlockList.StreamKey(request.StreamUrl);
            if (stream.Length == 0 || stream.Length > BlockList.MaxKeyLength) return (null, BlockError.InvalidStreamUrl);
        }
        if (!string.IsNullOrWhiteSpace(request.Homepage))
        {
            homepage = BlockList.HomepageKey(request.Homepage);
            // A bare host would withdraw every station sharing a generic site (facebook.com, radio.net…): require a real site.
            if (homepage.Length is < 4 or > BlockList.MaxKeyLength || !homepage.Contains('.')) return (null, BlockError.InvalidHomepage);
        }
        if (request.StationId is null && stream is null && homepage is null) return (null, BlockError.MissingTarget);

        // Blocking by station also withdraws its main stream, so duplicated copies of the same broadcast disappear too.
        if (request.StationId is { } id && stream is null &&
            await db.Stations.AsNoTracking().Where(s => s.Id == id).Select(s => s.StreamUrl).FirstOrDefaultAsync(ct) is { } own &&
            BlockList.StreamKey(own) is { Length: > 0 and <= BlockList.MaxKeyLength } ownKey)
            stream = ownKey;

        if (await db.BlockedStations.AnyAsync(b => b.StationUuid == request.StationId && b.StreamUrlNormalized == stream && b.HomepageNormalized == homepage, ct))
            return (null, BlockError.Duplicate);

        var rule = new BlockedStation { StationUuid = request.StationId, StreamUrlNormalized = stream, HomepageNormalized = homepage, Reason = reason, CreatedAt = clock.GetUtcNow() };
        db.BlockedStations.Add(rule);
        await db.SaveChangesAsync(ct);
        db.ChangeTracker.Clear();
        var affected = await store.ReconcileBlocksAsync(await CandidatesAsync(rule, ct), ct);
        Flush();
        logger.LogWarning("Station block {Id} added ({Reason}); {Affected} catalog stations hidden", rule.Id, reason, affected);
        return (new(BlockRule.From(rule), affected), BlockError.None);
    }

    public async Task<BlockResult?> UnblockAsync(int id, CancellationToken ct)
    {
        var rule = await db.BlockedStations.FirstOrDefaultAsync(b => b.Id == id, ct);
        if (rule is null) return null;
        db.BlockedStations.Remove(rule);
        await db.SaveChangesAsync(ct);
        db.ChangeTracker.Clear();
        var blocked = await db.Stations.AsNoTracking().Where(s => s.IsBlocked).Select(s => s.Id).ToListAsync(ct);
        var affected = await store.ReconcileBlocksAsync(blocked, ct);
        Flush();
        logger.LogWarning("Station block {Id} removed; {Affected} catalog stations restored", id, affected);
        return new(BlockRule.From(rule), affected);
    }

    /// <summary>Stations the new rule may match: exact id, or stations whose URLs mention the rule's host (verified in memory).</summary>
    private async Task<List<Guid>> CandidatesAsync(BlockedStation rule, CancellationToken ct)
    {
        var ids = new HashSet<Guid>();
        if (rule.StationUuid is { } id) ids.Add(id);
        if (rule.StreamUrlNormalized is { } stream)
        {
            var host = BlockList.HostOf(stream);
            ids.UnionWith(await db.Stations.AsNoTracking()
                .Where(s => s.StreamUrl.Contains(host) || (s.AlternateStreamUrl != null && s.AlternateStreamUrl.Contains(host)))
                .Select(s => s.Id).ToListAsync(ct));
        }
        if (rule.HomepageNormalized is { } homepage)
        {
            var host = BlockList.HostOf(homepage);
            ids.UnionWith(await db.Stations.AsNoTracking().Where(s => s.Homepage != null && s.Homepage.Contains(host)).Select(s => s.Id).ToListAsync(ct));
        }
        return ids.ToList();
    }

    /// <summary>Facets, discovery pools and metadata are cached in memory; drop them so counts and lists exclude the change.</summary>
    private void Flush()
    {
        if (cache is MemoryCache memory) memory.Compact(1.0);
    }
}
