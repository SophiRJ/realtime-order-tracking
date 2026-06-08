import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StatusUpdateEvent } from '../models/order.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class SignalRService {
  private hub!: signalR.HubConnection;

  orderStatusUpdated$ = new Subject<StatusUpdateEvent>();
  orderCreated$ = new Subject<any>();
  connectionState$ = new Subject<string>();

  constructor(private auth: AuthService) {}

  connect() {
    this.hub = new signalR.HubConnectionBuilder()
      .withUrl(environment.signalRUrl, {
        accessTokenFactory: () => this.auth.getToken() ?? ''
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    // Event: order status changed
    this.hub.on('OrderStatusUpdated', (event: StatusUpdateEvent) => {
      this.orderStatusUpdated$.next(event);
    });

    // Event: new order created
    this.hub.on('OrderCreated', (order: any) => {
      this.orderCreated$.next(order);
    });

    this.hub.onreconnecting(() => this.connectionState$.next('reconnecting'));
    this.hub.onreconnected(() => this.connectionState$.next('connected'));
    this.hub.onclose(() => this.connectionState$.next('disconnected'));

    this.hub.start()
      .then(() => this.connectionState$.next('connected'))
      .catch(err => {
        console.error('SignalR connection error:', err);
        this.connectionState$.next('error');
      });
  }

  disconnect() {
    this.hub?.stop();
  }
}
