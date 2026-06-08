using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using TrackingApi.Models;

namespace TrackingApi.Services;

public class JwtService
{
    private readonly IConfiguration _config;

    // Demo users — in production, use a real user store
    private readonly Dictionary<string, (string PasswordHash, string Role)> _users = new()
    {
        ["admin"] = (BCrypt.Net.BCrypt.HashPassword("admin123"), "Admin"),
        ["viewer"] = (BCrypt.Net.BCrypt.HashPassword("viewer123"), "Viewer")
    };

    public JwtService(IConfiguration config) => _config = config;

    public LoginResponse? Authenticate(LoginRequest request)
    {
        if (!_users.TryGetValue(request.Username, out var user)) return null;
        if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash)) return null;

        var expiry = DateTime.UtcNow.AddMinutes(double.Parse(_config["Jwt:ExpiryMinutes"]!));
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.Name, request.Username),
            new Claim(ClaimTypes.Role, user.Role),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: expiry,
            signingCredentials: creds);

        return new LoginResponse(
            new JwtSecurityTokenHandler().WriteToken(token),
            request.Username,
            user.Role,
            expiry);
    }
}
