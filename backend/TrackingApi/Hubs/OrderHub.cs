using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace TrackingApi.Hubs;

[Authorize]
public class OrderHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var role = Context.User?.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
        if (role == "Admin")
            await Groups.AddToGroupAsync(Context.ConnectionId, "Admins");

        await Groups.AddToGroupAsync(Context.ConnectionId, "AllUsers");
        await base.OnConnectedAsync();
    }

    // Admin can push manual status update from the hub
    public async Task SendStatusUpdate(string orderId, string status, string customerName)
    {
        await Clients.Group("AllUsers").SendAsync("OrderStatusUpdated", new
        {
            orderId,
            status,
            customerName,
            timestamp = DateTime.UtcNow
        });
    }
}
