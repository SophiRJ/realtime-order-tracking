using Microsoft.AspNetCore.Mvc;
using TrackingApi.Models;
using TrackingApi.Services;

namespace TrackingApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly JwtService _jwtService;

    public AuthController(JwtService jwtService) => _jwtService = jwtService;

    /// <summary>Login — returns JWT token</summary>
    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest request)
    {
        var result = _jwtService.Authenticate(request);
        if (result is null)
            return Unauthorized(new { message = "Invalid credentials" });

        return Ok(result);
    }
}
