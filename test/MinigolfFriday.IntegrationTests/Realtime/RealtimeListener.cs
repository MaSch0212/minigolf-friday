using System.Text.Json;
using System.Threading.Channels;
using Microsoft.AspNetCore.SignalR.Client;

namespace MinigolfFriday.IntegrationTests.Realtime;

internal sealed class RealtimeListener : IAsyncDisposable
{
    private static readonly TimeSpan _timeout = TimeSpan.FromSeconds(10);

    private readonly HubConnection _connection;
    private readonly Dictionary<string, Channel<JsonElement>> _received;

    private RealtimeListener(HubConnection connection, string[] methods)
    {
        _connection = connection;
        _received = methods.ToDictionary(x => x, _ => Channel.CreateUnbounded<JsonElement>());
        foreach (var (method, channel) in _received)
            connection.On<JsonElement>(method, x => channel.Writer.TryWrite(x));
    }

    public static async Task<RealtimeListener> ConnectAsync(
        string baseUrl,
        string token,
        params string[] methods
    )
    {
        var connection = new HubConnectionBuilder()
            .WithUrl(
                $"{baseUrl}/hubs/realtime-events",
                o => o.AccessTokenProvider = () => Task.FromResult<string?>(token)
            )
            .Build();
        var listener = new RealtimeListener(connection, methods);
        await connection.StartAsync();
        return listener;
    }

    public async Task<JsonElement> NextAsync(string method)
    {
        using var cts = new CancellationTokenSource(_timeout);
        try
        {
            return await _received[method].Reader.ReadAsync(cts.Token);
        }
        catch (OperationCanceledException)
        {
            throw new TimeoutException($"No '{method}' event received within {_timeout}.");
        }
    }

    public ValueTask DisposeAsync() => _connection.DisposeAsync();
}
