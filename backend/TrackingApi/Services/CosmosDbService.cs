using Microsoft.Azure.Cosmos;
using TrackingApi.Models;

namespace TrackingApi.Services;

public class CosmosDbService
{
    private readonly Container _container;

    public CosmosDbService(IConfiguration config)
    {
        var client = new CosmosClient(config["CosmosDb:ConnectionString"]);
        var database = client.GetDatabase(config["CosmosDb:DatabaseName"]);
        _container = database.GetContainer(config["CosmosDb:ContainerName"]);
    }

    public async Task<List<Order>> GetAllOrdersAsync()
    {
        var query = _container.GetItemQueryIterator<Order>("SELECT * FROM c ORDER BY c.updatedAt DESC");
        var results = new List<Order>();
        while (query.HasMoreResults)
            results.AddRange(await query.ReadNextAsync());
        return results;
    }

    public async Task<Order?> GetOrderAsync(string id)
    {
        try
        {
            var response = await _container.ReadItemAsync<Order>(id, new PartitionKey(id));
            return response.Resource;
        }
        catch (CosmosException ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public async Task<Order> CreateOrderAsync(Order order)
    {
        var response = await _container.CreateItemAsync(order, new PartitionKey(order.Id));
        return response.Resource;
    }

    public async Task<Order> UpdateOrderStatusAsync(string id, OrderStatus newStatus, string note)
    {
        var order = await GetOrderAsync(id) ?? throw new KeyNotFoundException($"Order {id} not found");

        order.Status = newStatus;
        order.UpdatedAt = DateTime.UtcNow;
        order.StatusHistory.Add(new StatusEvent { Status = newStatus, Note = note });

        var response = await _container.ReplaceItemAsync(order, order.Id, new PartitionKey(order.Id));
        return response.Resource;
    }
}
