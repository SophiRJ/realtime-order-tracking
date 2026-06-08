using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using TrackingApi.Hubs;
using TrackingApi.Models;
using TrackingApi.Services;

namespace TrackingApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly CosmosDbService _cosmos;
    private readonly IHubContext<OrderHub> _hub;

    public OrdersController(CosmosDbService cosmos, IHubContext<OrderHub> hub)
    {
        _cosmos = cosmos;
        _hub = hub;
    }

    [HttpGet]
    [Authorize(Policy = "AnyUser")]
    public async Task<IActionResult> GetAll() =>
        Ok(await _cosmos.GetAllOrdersAsync());

    /// <summary>Get order by ID</summary>
    [HttpGet("{id}")]
    [Authorize(Policy = "AnyUser")]
    public async Task<IActionResult> GetById(string id)
    {
        var order = await _cosmos.GetOrderAsync(id);
        return order is null ? NotFound() : Ok(order);
    }

    [HttpPost]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> Create([FromBody] Order order)
    {
        var created = await _cosmos.CreateOrderAsync(order);

        // Notify all connected clients in real time (send status as string)
        await _hub.Clients.Group("AllUsers").SendAsync("OrderCreated", new
        {
            id = created.Id,
            orderId = created.OrderId,
            customerName = created.CustomerName,
            product = created.Product,
            status = created.Status.ToString(),
            estimatedDelivery = created.EstimatedDelivery,
            createdAt = created.CreatedAt,
            updatedAt = created.UpdatedAt,
            statusHistory = created.StatusHistory
        });

        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    
    [HttpPatch("{id}/status")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateStatusRequest request)
    {
        try
        {
            var updated = await _cosmos.UpdateOrderStatusAsync(id, request.NewStatus, request.Note);

            
            await _hub.Clients.Group("AllUsers").SendAsync("OrderStatusUpdated", new
            {
                orderId = updated.OrderId,
                status = updated.Status.ToString(),
                customerName = updated.CustomerName,
                product = updated.Product,
                note = request.Note,
                timestamp = updated.UpdatedAt
            });

            return Ok(updated);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }
}
