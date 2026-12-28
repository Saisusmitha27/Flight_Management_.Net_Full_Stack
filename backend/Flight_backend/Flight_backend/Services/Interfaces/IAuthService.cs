using Flight_backend.DTOs.Auth;

namespace Flight_backend.Services.Interfaces
{
    public interface IAuthService
    {
        Task<RegisterResponseDto> RegisterAsync(
       RegisterRequestDto request);

        Task<LoginResponseDto?> LoginAsync(
            LoginRequestDto request);

        Task<UserProfileDto?> GetProfileAsync(int userId);
    }
}
