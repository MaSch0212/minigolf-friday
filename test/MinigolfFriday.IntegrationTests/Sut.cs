using System.Collections.Concurrent;
using System.Diagnostics;
using System.Runtime.CompilerServices;
using DotNet.Testcontainers.Builders;
using DotNet.Testcontainers.Containers;
using MinigolfFriday.IntegrationTests.Builders;

namespace MinigolfFriday.IntegrationTests;

internal interface IHttpClientAccessor
{
    HttpClient HttpClient { get; }
}

[TestClass]
internal sealed class Sut : IAsyncDisposable, IHttpClientAccessor
{
    private static readonly ConcurrentQueue<AppContainer> _freeSqliteAppContainers = new();

    private readonly AppContainer _app;
    private readonly HttpClient _httpClient;
    private readonly DateTime _start;

    public IContainer App => _app.Container;
    public MinigolfFridayClient AppClient { get; }
    public TimeSpan TokenExpiration => _app.TokenExpiration;
    public string AdminToken { get; private set; } = null!;
    public string AppBaseUrl => $"http://{App.Hostname}:{App.GetMappedPublicPort(80)}";

    HttpClient IHttpClientAccessor.HttpClient => _httpClient;

    private Sut(DateTime start, AppContainer app)
    {
        _start = start;

        _httpClient = new HttpClient();
        _app = app;
        AppClient = new MinigolfFridayClient(AppBaseUrl, _httpClient);
    }

    public async Task<string> Token(string loginToken) =>
        (await AppClient.GetTokenAsync(new() { LoginToken = loginToken })).Token;

    public UserBuilder User(string? alias = null) => new(this, alias);

    public MinigolfMapBuilder MinigolfMap(string? name = null) => new(this, name);

    public EventBuilder Event() => new(this);

    public EventTimeslotBuilder EventTimeslot(TimeSpan time, string mapId) =>
        new(this, time, mapId);

    public EventInstancePreconfigurationBuilder EventInstancePreconfiguration() => new(this);

    public async ValueTask DisposeAsync()
    {
        try
        {
            await TraceContainerLog(App, _start);
            await AppClient.ResetDatabase();
            GetAppContainerQueue(_app.DatabaseProvider).Enqueue(_app);
        }
        catch
        {
            await App.DisposeAsync();
            throw;
        }
        finally
        {
            _httpClient.Dispose();
        }
    }

    private static async Task TraceContainerLog(
        IContainer container,
        DateTime since = default,
        [CallerArgumentExpression(nameof(container))] string containerName = ""
    )
    {
        var (stdout, stderr) = await container.GetLogsAsync(since);
        Trace.WriteLine($"{containerName} (stdout):\n{stdout}");
        Trace.WriteLine($"{containerName} (stderr):\n{stderr}");
    }

    public static async Task<Sut> CreateAsync(
        DatabaseProvider databaseProvider,
        bool getAdminToken = true
    )
    {
        var start = DateTime.Now;
        var queue = GetAppContainerQueue(databaseProvider);
        if (!queue.TryDequeue(out var container))
            container = await CreateContainerAsync(databaseProvider);
        try
        {
            var scope = new Sut(start, container);
            if (getAdminToken)
            {
                scope.AdminToken = scope.AppClient.Token = (
                    await scope.AppClient.GetTokenAsync(new() { LoginToken = "admin" })
                ).Token;
            }
            return scope;
        }
        catch
        {
            queue.Enqueue(container);
            throw;
        }
    }

    [AssemblyInitialize]
    public static void InitializeAssembly(TestContext _)
    {
        AssertionOptions.AssertEquivalencyUsing(options =>
            options
                .Using<DateTimeOffset>(ctx =>
                    ctx.Subject.Should().BeCloseTo(ctx.Expectation, TimeSpan.FromSeconds(1))
                )
                .WhenTypeIs<DateTimeOffset>()
        );
    }

    [AssemblyCleanup]
    public static async Task CleanupAssembly()
    {
        await Task.WhenAll(
            _freeSqliteAppContainers.Select(x => x.Container.DisposeAsync().AsTask())
        );
    }

    private static ConcurrentQueue<AppContainer> GetAppContainerQueue(
        DatabaseProvider databaseProvider
    ) =>
        databaseProvider switch
        {
            DatabaseProvider.Sqlite => _freeSqliteAppContainers,
            _ => throw new ArgumentOutOfRangeException(nameof(databaseProvider))
        };

    private static async Task<AppContainer> CreateContainerAsync(DatabaseProvider databaseProvider)
    {
        if (databaseProvider != DatabaseProvider.Sqlite)
            throw new ArgumentOutOfRangeException(nameof(databaseProvider));

        var tokenExpiration = TimeSpan.FromSeconds(Random.Shared.Next(300, 180000));
        var container = new ContainerBuilder()
            .WithImage("masch0212/minigolf-friday:intttest")
            .WithPortBinding(80, true)
            .WithEnvironment("LOGGING__LOGLEVEL__MICROSOFT.ASPNETCORE", "Information")
            .WithEnvironment("LOGGING__ENABLEDBLOGGING", "true")
            .WithEnvironment("AUTHENTICATION__JWT__EXPIRATION", tokenExpiration.ToString())
            .WithEnvironment("DATABASE__PROVIDER", databaseProvider.ToString())
            .WithEnvironment(
                "DATABASE__SQLITECONNECTIONSTRING",
                "Data Source=data/MinigolfFriday.db"
            )
            .WithWaitStrategy(
                Wait.ForUnixContainer().UntilHttpRequestIsSucceeded(x => x.ForPath("healthz"))
            )
            .Build();
        try
        {
            await container.StartAsync();
        }
        catch
        {
            await TraceContainerLog(container);
            throw;
        }

        return new(container, tokenExpiration, databaseProvider);
    }

    private record AppContainer(
        IContainer Container,
        TimeSpan TokenExpiration,
        DatabaseProvider DatabaseProvider
    );
}
