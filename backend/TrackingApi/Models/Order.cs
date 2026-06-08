using Newtonsoft.Json;

namespace TrackingApi.Models;

[Newtonsoft.Json.JsonConverter(typeof(Newtonsoft.Json.Converters.StringEnumConverter))]
public enum OrderStatus
{
    Pending,
    Preparing,
    Shipped,
    OutForDelivery,
    Delivered,
    Cancelled
}

public class Order
{
    [JsonProperty("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [JsonProperty("orderId")]
    public string OrderId { get; set; } = string.Empty;

    [JsonProperty("customerName")]
    public string CustomerName { get; set; } = string.Empty;

    [JsonProperty("product")]
    public string Product { get; set; } = string.Empty;

    [JsonProperty("status")]
    public OrderStatus Status { get; set; } = OrderStatus.Pending;

    [JsonProperty("statusHistory")]
    public List<StatusEvent> StatusHistory { get; set; } = new();

    [JsonProperty("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [JsonProperty("updatedAt")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [JsonProperty("estimatedDelivery")]
    public DateTime EstimatedDelivery { get; set; }
}

public class StatusEvent
{
    [JsonProperty("status")]
    public OrderStatus Status { get; set; }

    [JsonProperty("timestamp")]
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;

    [JsonProperty("note")]
    public string Note { get; set; } = string.Empty;
}
