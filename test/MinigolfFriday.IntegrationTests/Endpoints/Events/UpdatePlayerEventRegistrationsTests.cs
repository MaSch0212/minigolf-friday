namespace MinigolfFriday.IntegrationTests.Endpoints.Events;

[TestClass]
public class UpdatePlayerEventRegistrationsTests
{
    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task UpdatePlayerEventRegistrations_WithFallback_Success(
        DatabaseProvider databaseProvider
    )
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var user = await sut.User().BuildAsync();
        var map = await sut.MinigolfMap().BuildAsync();
        var @event = await sut.Event()
            .WithRegistrationDeadline(DateTime.Now.AddHours(1))
            .WithTimeslot(map.Id, x => x.AllowFallback())
            .WithTimeslot(map.Id)
            .BuildAsync();
        await sut.AppClient.UpdateEventAsync(@event.Id, new() { Commit = true });
        var first = @event.Timeslots.First().Id;
        var second = @event.Timeslots.ElementAt(1).Id;

        await user.CallApi(x =>
            x.UpdatePlayerEventRegistrationsAsync(
                @event.Id,
                new()
                {
                    TimeslotRegistrations =
                    [
                        new() { TimeslotId = first, FallbackTimeslotId = second }
                    ]
                }
            )
        );

        var response = await user.CallApi(x => x.GetPlayerEventAsync(@event.Id));
        var registration = response.Event.Timeslots.Single(x => x.Id == first);
        registration.IsRegistered.Should().BeTrue();
        registration.ChosenFallbackTimeslotId.Should().Be(second);
    }

    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task UpdatePlayerEventRegistrations_Remove_Success(
        DatabaseProvider databaseProvider
    )
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var user = await sut.User().BuildAsync();
        var map = await sut.MinigolfMap().BuildAsync();
        var @event = await sut.Event()
            .WithRegistrationDeadline(DateTime.Now.AddHours(1))
            .WithTimeslot(map.Id)
            .BuildAsync();
        await sut.AppClient.UpdateEventAsync(@event.Id, new() { Commit = true });
        var timeslotId = @event.Timeslots.Single().Id;
        await user.CallApi(x =>
            x.UpdatePlayerEventRegistrationsAsync(
                @event.Id,
                new() { TimeslotRegistrations = [new() { TimeslotId = timeslotId }] }
            )
        );

        await user.CallApi(x =>
            x.UpdatePlayerEventRegistrationsAsync(@event.Id, new() { TimeslotRegistrations = [] })
        );

        var admin = await sut.AppClient.GetEventAsync(@event.Id);
        admin.Event.Timeslots.Single().PlayerIds.Should().BeEmpty();
    }
}
