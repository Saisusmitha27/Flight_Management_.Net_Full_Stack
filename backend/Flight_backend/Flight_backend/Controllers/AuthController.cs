using Flight_backend.DTOs;
using Flight_backend.DTOs.Auth;
using Flight_backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace Flight_backend.Controllers
{

    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {

        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        // POST: api/auth/register
        [HttpPost("register")]
        [AllowAnonymous]
        public async Task<IActionResult> Register(
            [FromBody] RegisterRequestDto request)
        {
            try
            {
                var result = await _authService.RegisterAsync(request);

                return StatusCode(StatusCodes.Status201Created,ApiResponse<RegisterResponseDto>.SuccessResponse("Registration successful.",result));
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(ApiResponse<RegisterResponseDto>.ErrorResponse(ex.Message));
            }
        }

        // POST: api/auth/login
        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<IActionResult> Login([FromBody] LoginRequestDto request)
        {
            var result = await _authService.LoginAsync(request);

            if (result == null)
            {
                return Unauthorized( ApiResponse<LoginResponseDto>.ErrorResponse("Invalid email or password."));
            }

            return Ok(
                ApiResponse<LoginResponseDto>.SuccessResponse("Login successful.",result));
        }

        // GET: api/auth/me
        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> GetProfile()
        {
            var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdValue, out var userId))
            {
                return Unauthorized(ApiResponse<UserProfileDto>.ErrorResponse("Invalid authentication token."));
            }

            var profile = await _authService.GetProfileAsync(userId);

            if (profile == null)
            {
                return NotFound(ApiResponse<UserProfileDto>.ErrorResponse("User profile not found."));
            }

            return Ok(
                ApiResponse<UserProfileDto>.SuccessResponse("Profile retrieved successfully.",profile));
        }
    }
}
