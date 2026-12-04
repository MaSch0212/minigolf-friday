namespace MinigolfFriday.IntegrationTests.Endpoints.Administration.Events.Instances;

[TestClass]
public class PutEventInstancesTests
{
    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task PutEventInstances_ReplacesGroups(DatabaseProvider databaseProvider)
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var map = await sut.MinigolfMap().BuildAsync();
        var users = await sut.User().BuildAsync(10);
        var @event = await sut.Event()
            .WithRegistrationDeadline(DateTime.Now.AddHours(1))
            .WithTimeslot(map.Id)
            .BuildAsync();
        var timeslotId = @event.Timeslots.Single().Id;
        foreach (var user in users)
        {
            await user.CallApi(x =>
                x.UpdatePlayerEventRegistrationsAsync(
                    @event.Id,
                    new() { TimeslotRegistrations = [new() { TimeslotId = timeslotId }] }
                )
            );
        }
        await sut.AppClient.SetRegistrationDeadline(@event.Id, DateTimeOffset.Now);
        var built = (await sut.AppClient.BuildEventInstancesAsync(@event.Id)).Instances;
        var groups = built.Single().Instances.ToArray();
        var movedPlayer = groups[0].PlayerIds.First();
        groups[0].PlayerIds.Remove(movedPlayer);
        groups[1].PlayerIds.Add(movedPlayer);

        await sut.AppClient.PutEventInstancesAsync(@event.Id, new() { Instances = built });

        var stored = (await sut.AppClient.GetEventInstancesAsync(@event.Id)).Instances;
        var storedGroups = stored.Single().Instances;
        storedGroups
            .Single(x => x.GroupCode == groups[1].GroupCode)
            .PlayerIds.Should()
            .BeEquivalentTo(groups[1].PlayerIds);
        storedGroups
            .Single(x => x.GroupCode == groups[0].GroupCode)
            .PlayerIds.Should()
            .BeEquivalentTo(groups[0].PlayerIds);
    }
}
