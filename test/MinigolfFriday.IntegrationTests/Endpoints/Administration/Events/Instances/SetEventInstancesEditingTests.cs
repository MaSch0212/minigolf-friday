namespace MinigolfFriday.IntegrationTests.Endpoints.Administration.Events.Instances;

[TestClass]
public class SetEventInstancesEditingTests
{
    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task SetEventInstancesEditing_SetsAndClearsEditor(
        DatabaseProvider databaseProvider
    )
    {
        await using var sut = await Sut.CreateAsync(databaseProvider);
        var admin = await sut.User().WithRoles(Role.Admin).BuildAsync();
        var @event = await sut.Event().BuildAsync();

        await admin.CallApi(x =>
            x.SetEventInstancesEditingAsync(@event.Id, new() { IsEditing = true })
        );
        var whileEditing = await sut.AppClient.GetEventAsync(@event.Id);
        await admin.CallApi(x =>
            x.SetEventInstancesEditingAsync(@event.Id, new() { IsEditing = false })
        );
        var afterwards = await sut.AppClient.GetEventAsync(@event.Id);

        whileEditing.Event.UserIdEditingInstances.Should().Be(admin.User.Id);
        afterwards.Event.UserIdEditingInstances.Should().BeNull();
    }
}
