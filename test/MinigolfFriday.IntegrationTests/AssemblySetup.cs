namespace MinigolfFriday.IntegrationTests;

[TestClass]
public sealed class AssemblySetup
{
    [AssemblyInitialize]
    public static void InitializeAssembly(TestContext _)
    {
        AssertionOptions.AssertEquivalencyUsing(options =>
            options
                .Using<DateTimeOffset>(ctx =>
                    ctx.Subject.Should().BeCloseTo(ctx.Expectation, TimeSpan.FromSeconds(1))
                )
                .WhenTypeIs<DateTimeOffset>()
        );
    }

    [AssemblyCleanup]
    public static Task CleanupAssembly() => Sut.DisposeContainersAsync();
}
