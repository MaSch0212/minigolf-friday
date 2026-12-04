namespace MinigolfFriday.IntegrationTests.Endpoints.Events;

[TestClass]
public class PatchPlayerEventRegistrationsTests
{
    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task PatchPlayerEventRegistrations_AddAndRemove_Success(
        DatabaseProvider databaseProvider
    )
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var user = await sut.User().BuildAsync();
        var map = await sut.MinigolfMap().BuildAsync();
        var @event = await sut.Event().WithTimeslot(map.Id).BuildAsync();
        var timeslotId = @event.Timeslots.Single().Id;

        await sut.AppClient.PatchPlayerEventRegistrationsAsync(
            @event.Id,
            new()
            {
                TimeslotId = timeslotId,
                UserId = user.User.Id,
                IsRegistered = true
            }
        );
        var added = await sut.AppClient.GetEventAsync(@event.Id);
        await sut.AppClient.PatchPlayerEventRegistrationsAsync(
            @event.Id,
            new()
            {
                TimeslotId = timeslotId,
                UserId = user.User.Id,
                IsRegistered = false
            }
        );
        var removed = await sut.AppClient.GetEventAsync(@event.Id);

        added.Event.Timeslots.Single().PlayerIds.Should().Equal(user.User.Id);
        removed.Event.Timeslots.Single().PlayerIds.Should().BeEmpty();
    }
}
