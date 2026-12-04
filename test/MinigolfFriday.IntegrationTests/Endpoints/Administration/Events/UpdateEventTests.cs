namespace MinigolfFriday.IntegrationTests.Endpoints.Administration.Events;

[TestClass]
public class UpdateEventTests
{
    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task UpdateEvent_Commit_PublishesEvent(DatabaseProvider databaseProvider)
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var user = await sut.User().BuildAsync();
        var @event = await sut.Event().BuildAsync();

        await sut.AppClient.UpdateEventAsync(@event.Id, new() { Commit = true });

        var playerEvents = await user.CallApi(x => x.GetPlayerEventsAsync(null, null));
        playerEvents.Events.Select(x => x.Id).Should().Equal(@event.Id);
    }

    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task UpdateEvent_ExternalUri_IsStored(DatabaseProvider databaseProvider)
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var @event = await sut.Event().BuildAsync();

        await sut.AppClient.UpdateEventAsync(
            @event.Id,
            new() { ExternalUri = "https://example.com/event" }
        );

        var response = await sut.AppClient.GetEventAsync(@event.Id);
        response.Event.ExternalUri.Should().Be("https://example.com/event");
    }
}
