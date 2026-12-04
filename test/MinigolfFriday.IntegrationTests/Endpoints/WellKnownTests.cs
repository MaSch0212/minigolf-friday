namespace MinigolfFriday.IntegrationTests.Endpoints;

[TestClass]
public class WellKnownTests
{
    [TestMethod]
    [DatabaseProviderDataSource]
    public async Task GetWellKnownConfiguration_Success(DatabaseProvider databaseProvider)
    {
        await using var sut = await Sut.CreateAsync(databaseProvider, getAdminToken: false);
        sut.AppClient.Token = null;

        var response = await sut.AppClient.GetWellKnownConfigurationAsync();

        response
            .VapidPublicKey.Should()
            .Be(
                "BKJZDFC-2bfX_haLCCzYKt6wljyeGvW5mrB_I_MEvl0m8UgjK6RgEMvSHWMQriHWZacrT5_jQgp-vEMIerV9B8E"
            );
    }
}
