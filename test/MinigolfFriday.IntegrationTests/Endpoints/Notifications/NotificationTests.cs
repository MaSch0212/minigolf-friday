namespace MinigolfFriday.IntegrationTests.Endpoints.Notifications;

[TestClass]
public class NotificationTests
{
    private const string PushEndpoint = "https://push.example.invalid/subscription";

    [TestMethod]
    public async Task SubscribeToNotifications_Success()
    {
        await using var sut = await Sut.CreateAsync();
        var user = await sut.User().BuildAsync();

        await user.CallApi(x =>
            x.SubscribeToNotificationsAsync(
                new()
                {
                    Lang = "en",
                    Endpoint = PushEndpoint,
                    P256DH = "key",
                    Auth = "auth",
                }
            )
        );

        var response = await sut.AppClient.GetUserAsync(user.User.Id);
        response.User.HasPushSubscription.Should().BeTrue();
    }

    [TestMethod]
    public async Task UnsubscribeFromNotifications_Success()
    {
        await using var sut = await Sut.CreateAsync();
        var user = await sut.User().BuildAsync();
        await user.CallApi(x =>
            x.SubscribeToNotificationsAsync(
                new()
                {
                    Lang = "en",
                    Endpoint = PushEndpoint,
                    P256DH = "key",
                    Auth = "auth",
                }
            )
        );

        await user.CallApi(x =>
            x.UnsubscribeFromNotificationsAsync(new() { Endpoint = PushEndpoint })
        );

        var response = await sut.AppClient.GetUserAsync(user.User.Id);
        response.User.HasPushSubscription.Should().BeFalse();
    }

    [TestMethod]
    public async Task SendNotification_Success()
    {
        await using var sut = await Sut.CreateAsync();
        var user = await sut.User().BuildAsync();

        var send = () =>
            user.CallApi(x => x.SendNotificationAsync(new() { Title = "Hi", Body = "There" }));

        await send.Should().NotThrowAsync();
    }
}
