import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Order, OrderStatus } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private apiUrl = `${environment.apiUrl}/api/orders`;

  constructor(private http: HttpClient) {}

  getAll() {
    return this.http.get<Order[]>(this.apiUrl);
  }

  getById(id: string) {
    return this.http.get<Order>(`${this.apiUrl}/${id}`);
  }

  create(order: Partial<Order>) {
    return this.http.post<Order>(this.apiUrl, order);
  }

  updateStatus(id: string, newStatus: OrderStatus, note: string) {
    return this.http.patch(`${this.apiUrl}/${id}/status`, { orderId: id, newStatus, note });
  }
}
