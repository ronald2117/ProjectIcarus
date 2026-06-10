using ProjectIcarus.Api.DTOs;

namespace ProjectIcarus.Api.Services;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<(string Username, string Email)> GetUserInfoAsync(int userId);
}
