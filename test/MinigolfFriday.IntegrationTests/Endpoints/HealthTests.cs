using System.Net;

namespace MinigolfFriday.IntegrationTests.Endpoints;

[TestClass]
public class HealthTests
{
    [TestMethod]
    public async Task Health_Success()
    {
        await using var sut = await Sut.CreateAsync(getAdminToken: false);
        using var client = new HttpClient();

        var response = await client.GetAsync($"{sut.AppBaseUrl}/healthz");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        (await response.Content.ReadAsStringAsync()).Should().Be("Healthy");
    }
}
