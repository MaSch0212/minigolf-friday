using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Nodes;

namespace MinigolfFriday.IntegrationTests.Push;

/// <summary>How the server identifies itself to a push service (RFC 8292, before its final form).</summary>
internal static class Vapid
{
    /// <summary>
    /// Returns the claims of the token of a push message, after checking that it was signed with
    /// the private key that belongs to <paramref name="publicKey"/>.
    /// </summary>
    public static JsonNode VerifiedClaims(PushRequest request, string publicKey)
    {
        request.Headers["Crypto-Key"].Should().Contain($"p256ecdsa={publicKey}");
        var authorization = request.Headers["Authorization"].Split(' ');
        authorization.Should().HaveCount(2);
        authorization[0].Should().Be("WebPush");
        var token = authorization[1].Split('.');
        token.Should().HaveCount(3);

        var point = Base64Url.DecodeFromChars(publicKey);
        using var key = ECDsa.Create(
            new ECParameters
            {
                Curve = ECCurve.NamedCurves.nistP256,
                Q = new() { X = point[1..33], Y = point[33..] },
            }
        );
        key.VerifyData(
                Encoding.ASCII.GetBytes($"{token[0]}.{token[1]}"),
                Base64Url.DecodeFromChars(token[2]),
                HashAlgorithmName.SHA256
            )
            .Should()
            .BeTrue("the token has to be signed with the server's VAPID key");

        return JsonNode.Parse(Base64Url.DecodeFromChars(token[1]))!;
    }
}
