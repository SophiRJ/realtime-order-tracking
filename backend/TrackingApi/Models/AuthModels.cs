namespace TrackingApi.Models;

public record LoginRequest(string Username, string Password);

public record LoginResponse(string Token, string Username, string Role, DateTime ExpiresAt);

public record UpdateStatusRequest(string OrderId, OrderStatus NewStatus, string Note);
