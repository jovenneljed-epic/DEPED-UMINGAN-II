using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using DepEdSchoolCMS.Api.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace DepEdSchoolCMS.Api.Security;

public record SessionUser(int Id, string Email, string Role, string SchoolId, string Name, long Exp);

public static class SessionAuth
{
    private static readonly string SigningKey =
        Environment.GetEnvironmentVariable("DEPED_AUTH_SECRET")
        ?? "DepEdUminganII-SchoolCMS-HMAC-Secret-2026-Key";

    public static bool IsSystemAdminRole(string? role) =>
        string.Equals(role, "Superintendent", StringComparison.OrdinalIgnoreCase)
        || string.Equals(role, "System Administrator", StringComparison.OrdinalIgnoreCase);

    public static string CreateToken(DepEdUser user, int validHours = 24)
    {
        var payload = new SessionUser(
            user.Id,
            user.Email,
            user.Role,
            user.SchoolId ?? string.Empty,
            user.Name ?? string.Empty,
            DateTimeOffset.UtcNow.AddHours(validHours).ToUnixTimeSeconds()
        );

        var jsonBytes = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(payload));
        var payloadPart = Base64UrlEncode(jsonBytes);
        var sigBytes = ComputeHmac(payloadPart);
        return $"{payloadPart}.{Base64UrlEncode(sigBytes)}";
    }

    public static bool TryAuthenticate(HttpRequest request, out SessionUser? user)
    {
        user = null;
        if (!request.Headers.TryGetValue("Authorization", out var headerValues))
            return false;

        var raw = headerValues.ToString();
        if (!raw.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            return false;

        var token = raw["Bearer ".Length..].Trim();
        var parts = token.Split('.');
        if (parts.Length != 2)
            return false;

        try
        {
            var expectedSig = ComputeHmac(parts[0]);
            var providedSig = Base64UrlDecode(parts[1]);
            if (providedSig.Length != expectedSig.Length || !CryptographicOperations.FixedTimeEquals(expectedSig, providedSig))
                return false;

            var payloadJson = Encoding.UTF8.GetString(Base64UrlDecode(parts[0]));
            var parsed = JsonSerializer.Deserialize<SessionUser>(payloadJson);
            if (parsed is null || parsed.Exp < DateTimeOffset.UtcNow.ToUnixTimeSeconds())
                return false;

            user = parsed;
            return true;
        }
        catch
        {
            return false;
        }
    }

    public static ActionResult? EnsureSchoolOwner(HttpRequest request, string? targetSchoolId, out SessionUser? user)
    {
        if (!TryAuthenticate(request, out user) || user is null)
        {
            return new UnauthorizedObjectResult(new { message = "Authentication required. Please log in with your school account." });
        }

        if (IsSystemAdminRole(user.Role) || string.IsNullOrWhiteSpace(user.SchoolId))
        {
            return new ObjectResult(new { message = "Only an authenticated school account can record or edit records inside a school." })
            {
                StatusCode = StatusCodes.Status403Forbidden
            };
        }

        if (string.IsNullOrWhiteSpace(targetSchoolId) || !string.Equals(user.SchoolId, targetSchoolId, StringComparison.OrdinalIgnoreCase))
        {
            return new ObjectResult(new { message = $"Access denied: School account (ID: {user.SchoolId}) can only record or edit data in its own school." })
            {
                StatusCode = StatusCodes.Status403Forbidden
            };
        }

        return null;
    }

    public static ActionResult? EnsureSystemAdmin(HttpRequest request, out SessionUser? user)
    {
        if (!TryAuthenticate(request, out user) || user is null)
        {
            return new UnauthorizedObjectResult(new { message = "Administrator authentication required." });
        }

        if (!IsSystemAdminRole(user.Role))
        {
            return new ObjectResult(new { message = "Access denied: Superintendent / Administrator privileges required." })
            {
                StatusCode = StatusCodes.Status403Forbidden
            };
        }

        return null;
    }

    public static ActionResult? EnsureSchoolOwnerOrAdmin(HttpRequest request, string? targetSchoolId, out SessionUser? user)
    {
        if (!TryAuthenticate(request, out user) || user is null)
        {
            return new UnauthorizedObjectResult(new { message = "Authentication required." });
        }

        if (IsSystemAdminRole(user.Role))
        {
            return null;
        }

        if (string.IsNullOrWhiteSpace(user.SchoolId) || string.IsNullOrWhiteSpace(targetSchoolId) ||
            !string.Equals(user.SchoolId, targetSchoolId, StringComparison.OrdinalIgnoreCase))
        {
            return new ObjectResult(new { message = $"Access denied: School account (ID: {user.SchoolId}) can only edit its own school profile." })
            {
                StatusCode = StatusCodes.Status403Forbidden
            };
        }

        return null;
    }

    private static byte[] ComputeHmac(string data)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(SigningKey));
        return hmac.ComputeHash(Encoding.UTF8.GetBytes(data));
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] Base64UrlDecode(string input)
    {
        var padded = input.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2: padded += "=="; break;
            case 3: padded += "="; break;
        }
        return Convert.FromBase64String(padded);
    }
}
