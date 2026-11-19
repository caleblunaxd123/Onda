using Onda.Domain;
namespace Onda.Application;

/// <summary>Administrator request to withdraw a station. At least one of StationId, StreamUrl or Homepage is required.</summary>
public sealed record BlockRequest(Guid? StationId, string? StreamUrl, string? Homepage, string? Reason);

public sealed record BlockRule(int Id, Guid? StationId, string? StreamUrl, string? Homepage, string Reason, DateTimeOffset CreatedAt)
{
    public static BlockRule From(BlockedStation b) => new(b.Id, b.StationUuid, b.StreamUrlNormalized, b.HomepageNormalized, b.Reason, b.CreatedAt);
}

/// <param name="AffectedStations">Catalog stations hidden (on block) or restored (on unblock) by this change.</param>
public sealed record BlockResult(BlockRule Rule, int AffectedStations);

public enum BlockError { None, MissingTarget, InvalidReason, InvalidStreamUrl, InvalidHomepage, Duplicate }

public interface IStationBlocks
{
    Task<IReadOnlyList<BlockRule>> ListAsync(CancellationToken ct);
    Task<(BlockResult? Result, BlockError Error)> BlockAsync(BlockRequest request, CancellationToken ct);
    /// <returns>Null when the rule does not exist.</returns>
    Task<BlockResult?> UnblockAsync(int id, CancellationToken ct);
}

/// <summary>
/// Immutable set of active withdrawal rules. Stream URLs compare scheme-insensitively (host, port, path and query);
/// homepages compare without scheme, "www." and trailing slash, so http/https copies of the same station match.
/// </summary>
public sealed class BlockList
{
    public const int MaxKeyLength = 450;
    public static readonly BlockList Empty = new([]);
    private readonly HashSet<Guid> ids = [];
    private readonly HashSet<string> streams = new(StringComparer.Ordinal);
    private readonly HashSet<string> homepages = new(StringComparer.Ordinal);

    public BlockList(IEnumerable<BlockedStation> rules)
    {
        foreach (var rule in rules)
        {
            if (rule.StationUuid is { } id) ids.Add(id);
            if (!string.IsNullOrEmpty(rule.StreamUrlNormalized)) streams.Add(rule.StreamUrlNormalized);
            if (!string.IsNullOrEmpty(rule.HomepageNormalized)) homepages.Add(rule.HomepageNormalized);
        }
    }

    public bool IsEmpty => ids.Count == 0 && streams.Count == 0 && homepages.Count == 0;

    public bool Matches(Guid id, string? streamUrl, string? alternateStreamUrl, string? homepage)
    {
        if (IsEmpty) return false;
        if (ids.Contains(id)) return true;
        if (streams.Count > 0 && (streams.Contains(StreamKey(streamUrl)) || streams.Contains(StreamKey(alternateStreamUrl)))) return true;
        return homepages.Count > 0 && HomepageKey(homepage) is { Length: > 0 } key && homepages.Contains(key);
    }

    public bool Matches(StationEntity s) => Matches(s.Id, s.StreamUrl, s.AlternateStreamUrl, s.Homepage);

    /// <summary>Normalized stream key, or "" when the value is not an absolute http(s) URL.</summary>
    public static string StreamKey(string? url) =>
        Uri.TryCreate(url?.Trim(), UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https" ? Text.NormalizeStream(uri.AbsoluteUri) : "";

    public static string HomepageKey(string? url) => Text.NormalizeHomepage(url);

    /// <summary>Host part of a normalized key, used to narrow SQL candidates before exact matching in memory.</summary>
    public static string HostOf(string key)
    {
        var end = key.IndexOfAny([':', '/']);
        return end < 0 ? key : key[..end];
    }
}
