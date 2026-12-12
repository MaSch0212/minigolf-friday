namespace MinigolfFriday.IntegrationTests.Endpoints.UserSettings;

[TestClass]
public class UserSettingsTests
{
    [TestMethod]
    public async Task GetUserSettings_Default_Success()
    {
        await using var sut = await Sut.CreateAsync();
        var user = await sut.User().BuildAsync();

        var response = await user.CallApi(x => x.GetUserSettingsAsync());

        response
            .Settings.Should()
            .BeEquivalentTo(
                new
                {
                    EnableNotifications = true,
                    NotifyOnEventPublish = true,
                    NotifyOnEventStart = true,
                    NotifyOnEventUpdated = true,
                    NotifyOnTimeslotStart = true,
                    SecondsToNotifyBeforeTimeslotStart = 600,
                }
            );
    }

    [TestMethod]
    public async Task UpdateUserSettings_Success()
    {
        await using var sut = await Sut.CreateAsync();
        var user = await sut.User().BuildAsync();

        await user.CallApi(x =>
            x.UpdateUserSettingsAsync(
                new() { NotifyOnEventStart = false, SecondsToNotifyBeforeTimeslotStart = 300 }
            )
        );

        var response = await user.CallApi(x => x.GetUserSettingsAsync());
        response.Settings.NotifyOnEventStart.Should().BeFalse();
        response.Settings.NotifyOnEventPublish.Should().BeTrue();
        response.Settings.SecondsToNotifyBeforeTimeslotStart.Should().Be(300);
    }
}
