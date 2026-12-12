using System.Threading.Channels;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace MinigolfFriday.IntegrationTests.Push;

/// <summary>
/// Stands in for the push service of a browser vendor: the server under test posts to it, from
/// inside its container.
/// </summary>
internal sealed class FakePushService : IAsyncDisposable
{
    private static readonly TimeSpan _timeout = TimeSpan.FromSeconds(10);

    private readonly WebApplication _app;
    private readonly Channel<PushRequest> _requests = Channel.CreateUnbounded<PushRequest>();

    /// <summary>The status every push is answered with.</summary>
    public int StatusCode { get; set; } = StatusCodes.Status201Created;

    /// <summary>The origin the server under test reaches this service at.</summary>
    public string Origin { get; private set; } = null!;

    private FakePushService(WebApplication app) => _app = app;

    public static async Task<FakePushService> StartAsync()
    {
        var builder = WebApplication.CreateSlimBuilder();
        builder.Logging.ClearProviders();
        // Every interface: on Linux the container reaches the host through the Docker bridge.
        builder.WebHost.ConfigureKestrel(x => x.ListenAnyIP(0));
        var app = builder.Build();
        var service = new FakePushService(app);
        app.Run(service.HandleAsync);
        await app.StartAsync();

        var address = app
            .Services.GetRequiredService<IServer>()
            .Features.Get<IServerAddressesFeature>()!
            .Addresses.First();
        service.Origin = $"http://{Sut.HostName}:{new Uri(address).Port}";
        return service;
    }

    /// <summary>A subscription as a browser would create it, with keys to read what it gets.</summary>
    public PushSubscriber CreateSubscriber() => new($"{Origin}/push/{Guid.NewGuid():N}");

    public async Task<PushRequest> NextAsync()
    {
        using var cts = new CancellationTokenSource(_timeout);
        try
        {
            return await _requests.Reader.ReadAsync(cts.Token);
        }
        catch (OperationCanceledException)
        {
            throw new TimeoutException($"No push message received within {_timeout}.");
        }
    }

    public ValueTask DisposeAsync() => _app.DisposeAsync();

    private async Task HandleAsync(HttpContext context)
    {
        using var body = new MemoryStream();
        await context.Request.Body.CopyToAsync(body);
        var headers = context.Request.Headers.ToDictionary(
            x => x.Key,
            x => x.Value.ToString(),
            StringComparer.OrdinalIgnoreCase
        );
        context.Response.StatusCode = StatusCode;
        await _requests.Writer.WriteAsync(
            new($"{Origin}{context.Request.Path}", headers, body.ToArray())
        );
    }
}

internal sealed record PushRequest(
    string Url,
    IReadOnlyDictionary<string, string> Headers,
    byte[] Body
);
