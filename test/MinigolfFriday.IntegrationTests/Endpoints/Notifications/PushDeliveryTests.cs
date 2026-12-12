using System.Net;
using System.Text.Json.Nodes;
using MinigolfFriday.IntegrationTests.Push;

namespace MinigolfFriday.IntegrationTests.Endpoints.Notifications;

[TestClass]
public class PushDeliveryTests
{
    [TestMethod]
    public async Task SendNotification_DeliversASignedAndEncryptedMessage()
    {
        await using var sut = await Sut.CreateAsync();
        await using var pushService = await FakePushService.StartAsync();
        using var subscriber = pushService.CreateSubscriber();
        var user = await sut.User().BuildAsync();
        await user.CallApi(x => x.SubscribeToNotificationsAsync(subscriber.Subscription("en")));

        await user.CallApi(x => x.SendNotificationAsync(new() { Title = "Hi", Body = "There" }));

        var request = await pushService.NextAsync();
        request.Url.Should().Be(subscriber.Endpoint);
        request.Headers.Should().ContainKey("TTL");

        var publicKey = (await sut.AppClient.GetWellKnownConfigurationAsync()).VapidPublicKey;
        var claims = Vapid.VerifiedClaims(request, publicKey);
        // The library leaves the port out; the push services of browsers use the default one.
        claims["aud"]!.GetValue<string>().Should().Be($"http://{Sut.HostName}");
        claims["sub"]!.GetValue<string>().Should().Be("mailto:example@example.com");
        // Push services refuse tokens that are valid for more than a day.
        DateTimeOffset
            .FromUnixTimeSeconds(claims["exp"]!.GetValue<long>())
            .Should()
            .BeAfter(DateTimeOffset.UtcNow)
            .And.BeBefore(DateTimeOffset.UtcNow.AddHours(24));

        var notification = subscriber.Decrypt(request)["notification"]!;
        notification["title"]!.GetValue<string>().Should().Be("Hi");
        notification["body"]!.GetValue<string>().Should().Be("There");
        notification["lang"]!.GetValue<string>().Should().Be("en");
        // The server under test has no client, so the file is looked up where the client has it.
        var icon = notification["icon"]!.GetValue<string>();
        File.Exists(Path.Combine(ClientAssets(), icon)).Should().BeTrue($"{icon} has to exist");
        notification["data"]!["type"]!.GetValue<string>().Should().Be("test-notification");
        ShouldOpen(notification, "/events");
    }

    [TestMethod]
    public async Task PublishAndStartEvent_NotifiesInTheLanguageOfTheSubscription()
    {
        await using var sut = await Sut.CreateAsync();
        await using var pushService = await FakePushService.StartAsync();
        using var subscriber = pushService.CreateSubscriber();
        var user = await sut.User().BuildAsync();
        await user.CallApi(x => x.SubscribeToNotificationsAsync(subscriber.Subscription("de")));
        var map = await sut.MinigolfMap("Pirate Bay").BuildAsync();
        var @event = await sut.Event()
            .WithRegistrationDeadline(DateTime.Now.AddHours(1))
            .WithTimeslot(map.Id)
            .BuildAsync();

        await sut.AppClient.UpdateEventAsync(@event.Id, new() { Commit = true });

        var published = subscriber.Decrypt(await pushService.NextAsync())["notification"]!;
        published["title"]!.GetValue<string>().Should().Be("Es wird wieder ⛳ gespielt!");
        published["lang"]!.GetValue<string>().Should().Be("de");
        published["data"]!["type"]!.GetValue<string>().Should().Be("event-published");
        ShouldOpen(published, $"/events/{@event.Id}");

        await user.CallApi(x =>
            x.UpdatePlayerEventRegistrationsAsync(
                @event.Id,
                new()
                {
                    TimeslotRegistrations =
                    [
                        new() { TimeslotId = @event.Timeslots.ElementAt(0).Id },
                    ],
                }
            )
        );
        await sut.AppClient.SetRegistrationDeadline(@event.Id, DateTime.Now);
        await sut.AppClient.BuildEventInstancesAsync(@event.Id);

        await sut.AppClient.StartEventAsync(@event.Id);

        var started = subscriber.Decrypt(await pushService.NextAsync())["notification"]!;
        started["title"]!.GetValue<string>().Should().Be("Die Räume wurden verteilt!");
        started["body"]!.GetValue<string>().Should().Contain("Pirate Bay");
        started["data"]!["type"]!.GetValue<string>().Should().Be("event-started");
        ShouldOpen(started, $"/events/{@event.Id}");
    }

    [TestMethod]
    [DataRow("https://push.example.invalid/subscription", null, DisplayName = "unreachable")]
    [DataRow(null, "broken", DisplayName = "broken key")]
    public async Task PublishAndStartEvent_NotifiesTheOthersWhenOneSubscriptionCannotBeSentTo(
        string? endpoint,
        string? p256dh
    )
    {
        await using var sut = await Sut.CreateAsync();
        await using var pushService = await FakePushService.StartAsync();
        using var unusable = pushService.CreateSubscriber();
        using var subscriber = pushService.CreateSubscriber();
        // Created first, so that its player is notified first when the event starts.
        var other = await sut.User().BuildAsync();
        var user = await sut.User().BuildAsync();
        var subscription = unusable.Subscription("en");
        subscription.Endpoint = endpoint ?? subscription.Endpoint;
        subscription.P256DH = p256dh ?? subscription.P256DH;
        await other.CallApi(x => x.SubscribeToNotificationsAsync(subscription));
        await user.CallApi(x => x.SubscribeToNotificationsAsync(subscriber.Subscription("en")));
        var map = await sut.MinigolfMap().BuildAsync();
        var @event = await sut.Event()
            .WithRegistrationDeadline(DateTime.Now.AddHours(1))
            .WithTimeslot(map.Id)
            .BuildAsync();

        await sut.AppClient.UpdateEventAsync(@event.Id, new() { Commit = true });

        var published = subscriber.Decrypt(await pushService.NextAsync())["notification"]!;
        published["data"]!["type"]!.GetValue<string>().Should().Be("event-published");

        foreach (var player in new[] { other, user })
        {
            await player.CallApi(x =>
                x.UpdatePlayerEventRegistrationsAsync(
                    @event.Id,
                    new()
                    {
                        TimeslotRegistrations =
                        [
                            new() { TimeslotId = @event.Timeslots.ElementAt(0).Id },
                        ],
                    }
                )
            );
        }
        await sut.AppClient.SetRegistrationDeadline(@event.Id, DateTime.Now);
        await sut.AppClient.BuildEventInstancesAsync(@event.Id);

        await sut.AppClient.StartEventAsync(@event.Id);

        var started = subscriber.Decrypt(await pushService.NextAsync())["notification"]!;
        started["data"]!["type"]!.GetValue<string>().Should().Be("event-started");
        // It may only be unusable for now, so it is kept.
        var response = await sut.AppClient.GetUserAsync(other.User.Id);
        response.User.HasPushSubscription.Should().BeTrue();
    }

    [TestMethod]
    [DataRow(HttpStatusCode.NotFound)]
    [DataRow(HttpStatusCode.Gone)]
    public async Task SendNotification_RemovesASubscriptionThatIsGone(HttpStatusCode status)
    {
        await using var sut = await Sut.CreateAsync();
        await using var pushService = await FakePushService.StartAsync();
        pushService.StatusCode = (int)status;
        using var subscriber = pushService.CreateSubscriber();
        var user = await sut.User().BuildAsync();
        await user.CallApi(x => x.SubscribeToNotificationsAsync(subscriber.Subscription("en")));

        await user.CallApi(x => x.SendNotificationAsync(new() { Title = "Hi", Body = "There" }));

        await pushService.NextAsync();
        var response = await sut.AppClient.GetUserAsync(user.User.Id);
        response.User.HasPushSubscription.Should().BeFalse();
    }

    [TestMethod]
    [DataRow(HttpStatusCode.TooManyRequests)]
    [DataRow(HttpStatusCode.InternalServerError)]
    [DataRow(HttpStatusCode.ServiceUnavailable)]
    public async Task SendNotification_KeepsASubscriptionAfterAPassingError(HttpStatusCode status)
    {
        await using var sut = await Sut.CreateAsync();
        await using var pushService = await FakePushService.StartAsync();
        pushService.StatusCode = (int)status;
        using var subscriber = pushService.CreateSubscriber();
        var user = await sut.User().BuildAsync();
        await user.CallApi(x => x.SubscribeToNotificationsAsync(subscriber.Subscription("en")));

        await user.CallApi(x => x.SendNotificationAsync(new() { Title = "Hi", Body = "There" }));

        await pushService.NextAsync();
        var response = await sut.AppClient.GetUserAsync(user.User.Id);
        response.User.HasPushSubscription.Should().BeTrue();
    }

    /// <summary>What Angular's service worker does when the notification is clicked.</summary>
    private static string ClientAssets()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(directory.FullName, "Directory.Packages.props")))
            directory = directory.Parent!;
        return Path.Combine(directory.FullName, "src", "client", "public");
    }

    private static void ShouldOpen(JsonNode notification, string url)
    {
        var onClick = notification["data"]!["onActionClick"]!["default"]!;
        onClick["url"]!.GetValue<string>().Should().Be(url);
        onClick["operation"]!.GetValue<string>().Should().Be("navigateLastFocusedOrOpen");
    }
}
