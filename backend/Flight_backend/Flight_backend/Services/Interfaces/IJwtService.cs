using Flight_backend.Models;

namespace Flight_backend.Services.Interfaces
{
    public interface IJwtService
    {
        (string Token, DateTime ExpiresAt) GenerateToken(User user);
    }
}
