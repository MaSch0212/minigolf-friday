using System.Buffers.Binary;
using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Nodes;

namespace MinigolfFriday.IntegrationTests.Push;

/// <summary>
/// The browser's side of a subscription: it owns the keys a push message is encrypted for, in the
/// <c>aesgcm</c> content coding of draft-ietf-webpush-encryption-04.
/// </summary>
internal sealed class PushSubscriber : IDisposable
{
    private readonly ECDiffieHellman _key = ECDiffieHellman.Create(ECCurve.NamedCurves.nistP256);
    private readonly byte[] _publicKey;
    private readonly byte[] _auth = RandomNumberGenerator.GetBytes(16);

    public PushSubscriber(string endpoint)
    {
        Endpoint = endpoint;
        _publicKey = ToPoint(_key.ExportParameters(false).Q);
    }

    public string Endpoint { get; }

    /// <summary>Encoded like the client sends it.</summary>
    public string P256DH => Convert.ToBase64String(_publicKey);

    /// <summary>Encoded like the client sends it.</summary>
    public string Auth => Convert.ToBase64String(_auth);

    public SubscribeToNotificationsRequest Subscription(string lang) =>
        new()
        {
            Lang = lang,
            Endpoint = Endpoint,
            P256DH = P256DH,
            Auth = Auth,
        };

    /// <summary>Reads a push message as the browser would, which fails on any wrong key.</summary>
    public JsonNode Decrypt(PushRequest request)
    {
        request.Headers["Content-Encoding"].Should().Be("aesgcm");
        var salt = Base64Url.DecodeFromChars(Parameter(request.Headers["Encryption"], "salt"));
        var serverPublicKey = Base64Url.DecodeFromChars(
            Parameter(request.Headers["Crypto-Key"], "dh")
        );

        using var serverKey = ECDiffieHellman.Create(
            new ECParameters
            {
                Curve = ECCurve.NamedCurves.nistP256,
                Q = FromPoint(serverPublicKey),
            }
        );
        var secret = _key.DeriveRawSecretAgreement(serverKey.PublicKey);
        var ikm = Derive(secret, _auth, Info("Content-Encoding: auth\0"), 32);
        byte[] context =
        [
            .. Info("P-256\0"),
            .. Length(_publicKey),
            .. _publicKey,
            .. Length(serverPublicKey),
            .. serverPublicKey,
        ];
        var key = Derive(ikm, salt, [.. Info("Content-Encoding: aesgcm\0"), .. context], 16);
        var nonce = Derive(ikm, salt, [.. Info("Content-Encoding: nonce\0"), .. context], 12);

        var plaintext = new byte[request.Body.Length - 16];
        using var aes = new AesGcm(key, 16);
        aes.Decrypt(
            nonce,
            request.Body.AsSpan(0, plaintext.Length),
            request.Body.AsSpan(plaintext.Length),
            plaintext
        );

        var padding = BinaryPrimitives.ReadUInt16BigEndian(plaintext);
        return JsonNode.Parse(plaintext.AsSpan(2 + padding))!;
    }

    public void Dispose() => _key.Dispose();

    private static byte[] Derive(byte[] ikm, byte[] salt, byte[] info, int length) =>
        HKDF.DeriveKey(HashAlgorithmName.SHA256, ikm, length, salt, info);

    private static byte[] Info(string value) => Encoding.ASCII.GetBytes(value);

    private static byte[] Length(byte[] value)
    {
        var length = new byte[2];
        BinaryPrimitives.WriteUInt16BigEndian(length, (ushort)value.Length);
        return length;
    }

    /// <summary>A value of a header like <c>dh=...;p256ecdsa=...</c>.</summary>
    private static string Parameter(string header, string name) =>
        header
            .Split([';', ','], StringSplitOptions.TrimEntries)
            .Single(x => x.StartsWith($"{name}=", StringComparison.Ordinal))[(name.Length + 1)..];

    private static byte[] ToPoint(ECPoint point) => [4, .. point.X!, .. point.Y!];

    private static ECPoint FromPoint(byte[] point) => new() { X = point[1..33], Y = point[33..] };
}
