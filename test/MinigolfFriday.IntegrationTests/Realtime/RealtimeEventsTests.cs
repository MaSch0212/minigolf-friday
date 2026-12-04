namespace MinigolfFriday.IntegrationTests.Realtime;

[TestClass]
public class RealtimeEventsTests
{
    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task CreateMap_SendsMapChanged(DatabaseProvider databaseProvider)
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        await using var listener = await RealtimeListener.ConnectAsync(
            sut.AppBaseUrl,
            sut.AdminToken,
            "MapChanged"
        );

        var map = await sut.MinigolfMap().BuildAsync();

        var @event = await listener.NextAsync("MapChanged");
        @event.GetProperty("mapId").GetString().Should().Be(map.Id);
        @event.GetProperty("changeType").GetString().Should().Be("created");
    }

    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task CreateUser_SendsUserChanged(DatabaseProvider databaseProvider)
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        await using var listener = await RealtimeListener.ConnectAsync(
            sut.AppBaseUrl,
            sut.AdminToken,
            "UserChanged"
        );

        var user = await sut.User().BuildAsync();

        var @event = await listener.NextAsync("UserChanged");
        @event.GetProperty("userId").GetString().Should().Be(user.User.Id);
    }

    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task UpdateEvent_SendsEventChanged(DatabaseProvider databaseProvider)
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var created = await sut.Event().BuildAsync();
        await using var listener = await RealtimeListener.ConnectAsync(
            sut.AppBaseUrl,
            sut.AdminToken,
            "EventChanged"
        );

        await sut.AppClient.UpdateEventAsync(created.Id, new() { Commit = true });

        var @event = await listener.NextAsync("EventChanged");
        @event.GetProperty("eventId").GetString().Should().Be(created.Id);
        @event.GetProperty("changeType").GetString().Should().Be("updated");
    }

    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task Register_SendsPlayerEventRegistrationChanged(
        DatabaseProvider databaseProvider
    )
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var user = await sut.User().BuildAsync();
        var map = await sut.MinigolfMap().BuildAsync();
        var created = await sut.Event()
            .WithRegistrationDeadline(DateTime.Now.AddHours(1))
            .WithTimeslot(map.Id)
            .BuildAsync();
        await using var listener = await RealtimeListener.ConnectAsync(
            sut.AppBaseUrl,
            await sut.Token(user.LoginToken),
            "PlayerEventRegistrationChanged"
        );

        await user.CallApi(x =>
            x.UpdatePlayerEventRegistrationsAsync(
                created.Id,
                new()
                {
                    TimeslotRegistrations = [new() { TimeslotId = created.Timeslots.Single().Id }]
                }
            )
        );

        var @event = await listener.NextAsync("PlayerEventRegistrationChanged");
        @event.GetProperty("eventId").GetString().Should().Be(created.Id);
    }

    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task UpdateUserSettings_SendsUserSettingsChanged(DatabaseProvider databaseProvider)
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var user = await sut.User().BuildAsync();
        await using var listener = await RealtimeListener.ConnectAsync(
            sut.AppBaseUrl,
            await sut.Token(user.LoginToken),
            "UserSettingsChanged"
        );

        await user.CallApi(x => x.UpdateUserSettingsAsync(new() { NotifyOnEventStart = false }));

        var @event = await listener.NextAsync("UserSettingsChanged");
        @event.ValueKind.Should().Be(System.Text.Json.JsonValueKind.Object);
    }
}
