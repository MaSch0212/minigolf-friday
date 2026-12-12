using Microsoft.Extensions.Options;

namespace MinigolfFriday.Domain.Options;

public class DatabaseOptions : IOptionsWithSection
{
    public static string SectionPath => "Database";
    public static Type? ValidatorType => typeof(DatabaseOptionsValidator);

    public bool SkipMigration { get; set; } = false;
    public string SqliteConnectionString { get; set; } = null!;
}

public class DatabaseOptionsValidator : IValidateOptions<DatabaseOptions>
{
    public ValidateOptionsResult Validate(string? name, DatabaseOptions options)
    {
        if (string.IsNullOrEmpty(options.SqliteConnectionString))
        {
            return ValidateOptionsResult.Fail("Database:SqliteConnectionString must be set");
        }

        return ValidateOptionsResult.Success;
    }
}
