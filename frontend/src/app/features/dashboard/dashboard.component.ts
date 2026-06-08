import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { OrdersService } from '../../core/services/orders.service';
import { SignalRService } from '../../core/services/signalr.service';
import { AuthService } from '../../core/services/auth.service';
import { Router } from '@angular/router';
import {
  Order, OrderStatus, StatusUpdateEvent, STATUS_LABELS, STATUS_COLORS, STATUS_STEPS
} from '../../core/models/order.model';

const CUSTOMERS = [
  'Ana García','Carlos López','María Martínez','José Rodríguez','Laura Sánchez',
  'Pablo Fernández','Elena Ruiz','Diego Torres','Carmen Jiménez','Alejandro Moreno',
  'Isabel Navarro','Rubén Castillo','Sofía Herrera','Javier Romero','Lucía Domínguez'
];
const PRODUCTS = [
  'Laptop Pro 15','Smartphone X12','Auriculares BT','Teclado mecánico','Monitor 4K',
  'Ratón inalámbrico','Webcam HD','Disco SSD 1TB','Tablet 10"','Impresora láser',
  'Silla ergonómica','Hub USB-C','Cargador rápido','Altavoz Bluetooth','Cable HDMI 2m'
];

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="app" [class.is-admin]="auth.isAdmin()" [class.is-viewer]="!auth.isAdmin()">

      <!-- Header -->
      <header>
        <div class="brand">
          📦 Order Tracker
          <span class="badge">LIVE</span>
          <span class="role-chip" [class.admin-chip]="auth.isAdmin()" [class.viewer-chip]="!auth.isAdmin()">
            {{ auth.isAdmin() ? '⚡ ADMIN' : '👁 VIEWER' }}
          </span>
        </div>
        <div class="header-center" *ngIf="auth.isAdmin()">
          <button class="new-order-btn" (click)="showNewOrder.set(true)">+ Nuevo Pedido</button>
        </div>
        <div class="header-right">
          <span class="connection-dot" [class.connected]="connectionState()==='connected'"></span>
          <span class="conn-label">{{ connectionState() === 'connected' ? 'Conectado' : 'Desconectado' }}</span>
          <span class="user">{{ auth.currentUser()?.username }}</span>
          <button class="logout-btn" (click)="logout()">Salir</button>
        </div>
      </header>

      <!-- Viewer banner -->
      <div class="viewer-banner" *ngIf="!auth.isAdmin()">
        👁️ Modo <strong>Viewer</strong> — Solo lectura en tiempo real. No puedes crear ni modificar pedidos.
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card" *ngFor="let s of stats()">
          <div class="stat-icon">{{ s.icon }}</div>
          <div class="stat-value" [style.color]="s.color">{{ s.count }}</div>
          <div class="stat-label">{{ s.label }}</div>
          <div class="stat-bar">
            <div class="stat-bar-fill" [style.width]="getPercent(s.count)+'%'" [style.background]="s.color"></div>
          </div>
        </div>
      </div>

      <!-- Live notifications -->
      <div class="notifications" *ngIf="notifications().length > 0">
        <div class="notif-title">🔔 Actividad reciente</div>
        <div class="notif" *ngFor="let n of notifications()">
          <span class="notif-dot" [style.background]="getStatusColor(n.status)"></span>
          <strong>{{ n.customerName }}</strong> — {{ n.orderId }}
          <span class="notif-arrow">→</span>
          <span class="notif-status" [style.color]="getStatusColor(n.status)">{{ getStatusLabel(n.status) }}</span>
          <span class="notif-time">{{ n.timestamp | date:'HH:mm:ss' }}</span>
        </div>
      </div>

      <!-- Table -->
      <div class="table-wrap">
        <div class="table-header">
          <span class="table-title">Pedidos ({{ orders().length }})</span>
          <span class="table-hint" *ngIf="auth.isAdmin()">Haz clic en un pedido para ver detalles y cambiar estado</span>
          <span class="table-hint" *ngIf="!auth.isAdmin()">Haz clic en un pedido para ver el historial</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Cliente</th>
              <th>Producto</th>
              <th>Estado</th>
              <th>Progreso</th>
              <th>Entrega est.</th>
              <th>Actualizado</th>
              <th *ngIf="auth.isAdmin()">Acción rápida</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let order of orders()"
                [class.updated]="isUpdated(order.orderId)"
                (click)="openDetail(order)" style="cursor:pointer">
              <td><code>{{ order.orderId }}</code></td>
              <td>
                <div class="customer-cell">
                  <div class="avatar">{{ order.customerName[0] }}</div>
                  {{ order.customerName }}
                </div>
              </td>
              <td>{{ order.product }}</td>
              <td>
                <span class="status-badge"
                  [style.background]="getStatusColor(order.status) + '22'"
                  [style.color]="getStatusColor(order.status)"
                  [style.border]="'1px solid ' + getStatusColor(order.status) + '44'">
                  {{ getStatusLabel(order.status) }}
                </span>
              </td>
              <td>
                <div class="progress-bar">
                  <div class="step" *ngFor="let step of statusSteps"
                    [class.done]="isStepDone(order.status, step)"
                    [class.active]="order.status === step">
                  </div>
                </div>
                <div class="progress-text">
                  {{ getStepIndex(order.status) }}/{{ statusSteps.length }}
                </div>
              </td>
              <td class="date-cell">{{ order.estimatedDelivery | date:'dd/MM/yy' }}</td>
              <td class="date-cell">{{ order.updatedAt | date:'dd/MM HH:mm' }}</td>
              <td *ngIf="auth.isAdmin()" (click)="$event.stopPropagation()">
                <div class="action-btns">
                  <button *ngFor="let next of getNextStatuses(order.status)"
                    class="action-btn"
                    [style.background]="getStatusColor(next) + '22'"
                    [style.color]="getStatusColor(next)"
                    [style.border]="'1px solid ' + getStatusColor(next) + '55'"
                    (click)="changeStatus(order, next)">
                    {{ next === 'Cancelled' ? '✕ Cancelar' : '→ ' + getStatusLabel(next) }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="empty" *ngIf="orders().length === 0">
          <div class="empty-icon">📭</div>
          <div>No hay pedidos todavía</div>
          <div class="empty-sub" *ngIf="auth.isAdmin()">Usa el botón "Nuevo Pedido" para empezar</div>
        </div>
      </div>
    </div>

    <!-- ── MODAL DETALLE ── -->
    <div class="modal-overlay" *ngIf="selectedOrder()" (click)="closeDetail()">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <div class="modal-order-id">{{ selectedOrder()?.orderId }}</div>
            <div class="modal-meta">{{ selectedOrder()?.customerName }} · {{ selectedOrder()?.product }}</div>
          </div>
          <button class="close-btn" (click)="closeDetail()">✕</button>
        </div>

        <div class="modal-status-row">
          <span class="status-badge big"
            [style.background]="getStatusColor(selectedOrder()!.status) + '22'"
            [style.color]="getStatusColor(selectedOrder()!.status)"
            [style.border]="'1px solid ' + getStatusColor(selectedOrder()!.status) + '55'">
            {{ getStatusLabel(selectedOrder()!.status) }}
          </span>
          <span class="modal-delivery">📅 Entrega estimada: {{ selectedOrder()?.estimatedDelivery | date:'dd/MM/yyyy' }}</span>
        </div>

        <!-- Stepper -->
        <div class="stepper">
          <div class="step-item" *ngFor="let step of statusSteps"
            [class.done]="isStepDone(selectedOrder()!.status, step)"
            [class.active]="selectedOrder()!.status === step"
            [class.cancelled]="selectedOrder()!.status === 'Cancelled'">
            <div class="step-circle">
              <span *ngIf="isStepDone(selectedOrder()!.status, step)">✓</span>
              <span *ngIf="selectedOrder()!.status === step && step !== 'Cancelled'">●</span>
            </div>
            <div class="step-label">{{ getStatusLabel(step) }}</div>
          </div>
        </div>

        <!-- Timeline -->
        <div class="timeline">
          <div class="section-title">📋 Historial de cambios</div>
          <div class="timeline-item" *ngFor="let event of selectedOrder()?.statusHistory; let last = last">
            <div class="tl-line" *ngIf="!last"></div>
            <div class="tl-dot" [style.background]="getStatusColor(event.status)"></div>
            <div class="tl-content">
              <div class="tl-status" [style.color]="getStatusColor(event.status)">{{ getStatusLabel(event.status) }}</div>
              <div class="tl-note" *ngIf="event.note">{{ event.note }}</div>
              <div class="tl-time">{{ event.timestamp | date:'dd/MM/yyyy · HH:mm:ss' }}</div>
            </div>
          </div>
          <div class="empty-small" *ngIf="!selectedOrder()?.statusHistory?.length">Sin historial registrado</div>
        </div>

        <!-- Admin actions -->
        <div class="modal-actions" *ngIf="auth.isAdmin() && getNextStatuses(selectedOrder()!.status).length > 0">
          <div class="section-title">⚡ Cambiar estado</div>
          <div class="action-btns">
            <button *ngFor="let next of getNextStatuses(selectedOrder()!.status)"
              class="action-btn large"
              [style.background]="getStatusColor(next) + '22'"
              [style.color]="getStatusColor(next)"
              [style.border]="'1px solid ' + getStatusColor(next) + '55'"
              (click)="changeStatus(selectedOrder()!, next); closeDetail()">
              {{ next === 'Cancelled' ? '✕ Cancelar pedido' : '→ Marcar como ' + getStatusLabel(next) }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── MODAL NUEVO PEDIDO (ADMIN) ── -->
    <div class="modal-overlay" *ngIf="showNewOrder()" (click)="showNewOrder.set(false)">
      <div class="modal small" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-order-id">+ Nuevo Pedido</div>
          <button class="close-btn" (click)="showNewOrder.set(false)">✕</button>
        </div>

        <div class="form-group">
          <label>Cliente</label>
          <select [(ngModel)]="newOrder.customerName">
            <option *ngFor="let c of customers" [value]="c">{{ c }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>Producto</label>
          <select [(ngModel)]="newOrder.product">
            <option *ngFor="let p of products" [value]="p">{{ p }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>ID de pedido</label>
          <input type="text" [(ngModel)]="newOrder.orderId" placeholder="ORD-1234" />
        </div>

        <button class="submit-btn" (click)="createOrder()" [disabled]="creatingOrder()">
          {{ creatingOrder() ? 'Creando...' : '📦 Crear pedido' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .app { min-height: 100vh; color: #e2e8f0; font-family: system-ui, sans-serif; }
    .is-admin { background: #0a1628; }
    .is-viewer { background: #120a28; }

    /* Header */
    .is-admin header { background: #0f2044; border-bottom: 2px solid #3b82f6; }
    .is-viewer header { background: #1a0f35; border-bottom: 2px solid #8b5cf6; }
    header { display: flex; justify-content: space-between; align-items: center; padding: 14px 24px; }
    .brand { font-size: 1.1rem; font-weight: 700; color: #f8fafc; display: flex; align-items: center; gap: 10px; }
    .badge { background: #ef4444; color: white; font-size: 0.6rem; padding: 2px 7px; border-radius: 99px; animation: pulse 1.5s infinite; }
    .role-chip { font-size: 0.7rem; padding: 3px 10px; border-radius: 99px; font-weight: 700; }
    .admin-chip { background: #3b82f622; color: #60a5fa; border: 1px solid #3b82f644; }
    .viewer-chip { background: #8b5cf622; color: #a78bfa; border: 1px solid #8b5cf644; }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }

    .header-center { flex: 1; display: flex; justify-content: center; }
    .new-order-btn {
      background: #3b82f6; color: white; border: none; padding: 8px 20px;
      border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 0.9rem; transition: background .2s;
    }
    .new-order-btn:hover { background: #2563eb; }

    .header-right { display: flex; align-items: center; gap: 12px; font-size: 0.85rem; }
    .connection-dot { width: 8px; height: 8px; border-radius: 50%; background: #ef4444; }
    .connection-dot.connected { background: #22c55e; box-shadow: 0 0 6px #22c55e88; }
    .conn-label { color: #94a3b8; }
    .user { color: #e2e8f0; font-weight: 600; }
    .logout-btn { background: #334155; border: none; color: #e2e8f0; padding: 6px 14px; border-radius: 6px; cursor: pointer; }
    .logout-btn:hover { background: #475569; }

    .viewer-banner {
      margin: 0; padding: 10px 24px; background: #8b5cf611;
      border-bottom: 1px solid #8b5cf633; color: #a78bfa; font-size: 0.85rem;
    }

    /* Stats grid */
    .stats-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; padding: 20px 24px; }
    .stat-card {
      background: #1e293b; border-radius: 12px; padding: 16px; border: 1px solid #334155;
    }
    .is-admin .stat-card { border-color: #1e3a5f; }
    .is-viewer .stat-card { border-color: #2d1b69; }
    .stat-icon { font-size: 1.4rem; margin-bottom: 8px; }
    .stat-value { font-size: 1.8rem; font-weight: 700; }
    .stat-label { font-size: 0.75rem; color: #64748b; margin: 4px 0 8px; }
    .stat-bar { height: 4px; background: #334155; border-radius: 2px; }
    .stat-bar-fill { height: 100%; border-radius: 2px; transition: width .5s; }

    /* Notifications */
    .notifications { margin: 0 24px 16px; background: #1e293b; border-radius: 12px; padding: 16px; border: 1px solid #334155; }
    .notif-title { font-size: 0.75rem; text-transform: uppercase; color: #64748b; letter-spacing: .05em; margin-bottom: 10px; }
    .notif { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; padding: 5px 0; border-bottom: 1px solid #33415533; }
    .notif:last-child { border: none; }
    .notif-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .notif-arrow { color: #475569; }
    .notif-status { font-weight: 600; }
    .notif-time { margin-left: auto; color: #64748b; font-size: 0.75rem; }

    /* Table */
    .table-wrap { padding: 0 24px 24px; }
    .table-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .table-title { font-weight: 600; color: #f8fafc; }
    .table-hint { font-size: 0.75rem; color: #475569; }
    table { width: 100%; border-collapse: collapse; background: #1e293b; border-radius: 12px; overflow: hidden; }
    th { text-align: left; padding: 12px 16px; font-size: 0.7rem; text-transform: uppercase; color: #64748b; letter-spacing: .05em; border-bottom: 1px solid #334155; }
    td { padding: 14px 16px; border-bottom: 1px solid #0f172a; font-size: 0.88rem; }
    tr:last-child td { border: none; }
    tr:hover td { background: #263348; }
    tr.updated td { background: #0f2e1a; }
    code { background: #334155; padding: 3px 8px; border-radius: 5px; font-size: 0.78rem; color: #93c5fd; }
    .date-cell { color: #64748b; font-size: 0.8rem; }

    .customer-cell { display: flex; align-items: center; gap: 8px; }
    .avatar { width: 28px; height: 28px; border-radius: 50%; background: #3b82f622; color: #60a5fa; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.8rem; flex-shrink: 0; }
    .is-viewer .avatar { background: #8b5cf622; color: #a78bfa; }

    .status-badge { padding: 4px 12px; border-radius: 99px; font-size: 0.78rem; font-weight: 600; }
    .status-badge.big { padding: 8px 20px; font-size: 0.95rem; }

    .progress-bar { display: flex; gap: 3px; }
    .step { width: 20px; height: 5px; border-radius: 3px; background: #334155; transition: all .3s; }
    .step.done { background: #22c55e; }
    .step.active { background: #3b82f6; animation: pulse 1s infinite; }
    .progress-text { font-size: 0.7rem; color: #475569; margin-top: 3px; }

    .action-btns { display: flex; gap: 5px; flex-wrap: wrap; }
    .action-btn { padding: 4px 10px; border: none; border-radius: 6px; font-size: 0.72rem; font-weight: 600; cursor: pointer; transition: opacity .2s; }
    .action-btn:hover { opacity: .75; }
    .action-btn.large { padding: 10px 18px; font-size: 0.88rem; border-radius: 8px; }

    .empty { text-align: center; padding: 60px; color: #475569; }
    .empty-icon { font-size: 3rem; margin-bottom: 12px; }
    .empty-sub { font-size: 0.85rem; margin-top: 6px; color: #334155; }
    .empty-small { color: #475569; font-size: 0.85rem; padding: 12px 0; }

    /* Modal */
    .modal-overlay { position: fixed; inset: 0; background: #00000099; display: flex; align-items: center; justify-content: center; z-index: 100; backdrop-filter: blur(4px); }
    .modal { background: #1e293b; border-radius: 16px; padding: 28px; width: 580px; max-width: 95vw; max-height: 85vh; overflow-y: auto; border: 1px solid #334155; }
    .modal.small { width: 420px; }
    .modal-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .modal-order-id { font-size: 1.3rem; font-weight: 700; color: #f8fafc; }
    .modal-meta { color: #94a3b8; font-size: 0.88rem; margin-top: 4px; }
    .modal-status-row { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
    .modal-delivery { font-size: 0.82rem; color: #64748b; }
    .close-btn { background: #334155; border: none; color: #e2e8f0; width: 30px; height: 30px; border-radius: 7px; cursor: pointer; font-size: 0.9rem; flex-shrink: 0; }

    .section-title { font-size: 0.75rem; text-transform: uppercase; color: #64748b; letter-spacing: .05em; margin-bottom: 14px; }

    .stepper { display: flex; margin-bottom: 28px; position: relative; }
    .stepper::before { content: ''; position: absolute; top: 15px; left: 15px; right: 15px; height: 2px; background: #334155; z-index: 0; }
    .step-item { flex: 1; text-align: center; position: relative; z-index: 1; }
    .step-circle { width: 30px; height: 30px; border-radius: 50%; background: #334155; margin: 0 auto 6px; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 700; transition: all .3s; }
    .step-item.done .step-circle { background: #22c55e; color: white; }
    .step-item.active .step-circle { background: #3b82f6; color: white; animation: pulse 1s infinite; }
    .step-label { font-size: 0.65rem; color: #64748b; }
    .step-item.done .step-label, .step-item.active .step-label { color: #cbd5e1; }

    .timeline { margin-bottom: 24px; }
    .timeline-item { display: flex; gap: 14px; margin-bottom: 14px; position: relative; }
    .tl-dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 4px; flex-shrink: 0; }
    .tl-line { position: absolute; left: 4px; top: 14px; bottom: -14px; width: 2px; background: #334155; }
    .tl-status { font-weight: 600; font-size: 0.88rem; }
    .tl-note { color: #94a3b8; font-size: 0.78rem; margin-top: 2px; }
    .tl-time { color: #64748b; font-size: 0.72rem; margin-top: 2px; }

    .modal-actions { border-top: 1px solid #334155; padding-top: 20px; }

    /* Form */
    .form-group { margin-bottom: 16px; }
    label { display: block; font-size: 0.82rem; font-weight: 600; color: #94a3b8; margin-bottom: 6px; }
    select, input[type=text] { width: 100%; padding: 10px 12px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color: #e2e8f0; font-size: 0.9rem; }
    select:focus, input:focus { outline: none; border-color: #3b82f6; }
    .submit-btn { width: 100%; padding: 12px; background: #3b82f6; color: white; border: none; border-radius: 8px; font-size: 0.95rem; font-weight: 600; cursor: pointer; margin-top: 8px; }
    .submit-btn:hover:not(:disabled) { background: #2563eb; }
    .submit-btn:disabled { opacity: .6; cursor: not-allowed; }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  orders = signal<Order[]>([]);
  notifications = signal<StatusUpdateEvent[]>([]);
  connectionState = signal<string>('connecting');
  selectedOrder = signal<Order | null>(null);
  showNewOrder = signal(false);
  creatingOrder = signal(false);
  recentlyUpdated = new Set<string>();
  statusSteps = STATUS_STEPS;
  customers = CUSTOMERS;
  products = PRODUCTS;

  newOrder = { customerName: CUSTOMERS[0], product: PRODUCTS[0], orderId: this.randomOrderId() };

  private subs: Subscription[] = [];

  constructor(
    private ordersService: OrdersService,
    public signalR: SignalRService,
    public auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadOrders();
    this.signalR.connect();
    this.subs.push(
      this.signalR.connectionState$.subscribe(s => this.connectionState.set(s)),
      this.signalR.orderStatusUpdated$.subscribe(event => {
        this.orders.update(orders => orders.map(o =>
          o.orderId === event.orderId ? { ...o, status: event.status, updatedAt: event.timestamp } : o));
        if (this.selectedOrder()?.orderId === event.orderId)
          this.selectedOrder.update(o => o ? { ...o, status: event.status } : o);
        this.notifications.update(n => [event, ...n].slice(0, 5));
        this.recentlyUpdated.add(event.orderId);
        setTimeout(() => this.recentlyUpdated.delete(event.orderId), 3000);
      }),
      this.signalR.orderCreated$.subscribe(order => {
        // Ensure status is always a string when arriving via SignalR
        const normalized = { ...order, status: order.status ?? 'Pending' };
        this.orders.update(orders => [normalized, ...orders]);
      })
    );
  }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
    this.signalR.disconnect();
  }

  loadOrders() {
    this.ordersService.getAll().subscribe(orders => this.orders.set(orders));
  }

  logout() { this.signalR.disconnect(); this.auth.logout(); }

  openDetail(order: Order) {
    this.ordersService.getById(order.id).subscribe(full => this.selectedOrder.set(full));
  }

  closeDetail() { this.selectedOrder.set(null); }

  changeStatus(order: Order, newStatus: OrderStatus) {
    const note = `Actualizado a ${STATUS_LABELS[newStatus]}`;
    this.ordersService.updateStatus(order.id, newStatus, note).subscribe();
  }

  createOrder() {
    this.creatingOrder.set(true);
    const order = {
      orderId: this.newOrder.orderId || this.randomOrderId(),
      customerName: this.newOrder.customerName,
      product: this.newOrder.product,
      status: 'Pending' as OrderStatus,
      estimatedDelivery: new Date(Date.now() + 3 * 86400000).toISOString()
    };
    this.ordersService.create(order).subscribe({
      next: () => {
        this.showNewOrder.set(false);
        this.creatingOrder.set(false);
        this.newOrder = { customerName: CUSTOMERS[0], product: PRODUCTS[0], orderId: this.randomOrderId() };
      },
      error: () => this.creatingOrder.set(false)
    });
  }

  getNextStatuses(current: OrderStatus): OrderStatus[] {
    if (current === 'Cancelled' || current === 'Delivered') return [];
    const idx = STATUS_STEPS.indexOf(current);
    const next: OrderStatus[] = [];
    if (idx >= 0 && idx < STATUS_STEPS.length - 1) next.push(STATUS_STEPS[idx + 1]);
    next.push('Cancelled');
    return next;
  }

  getStatusLabel(status: string) { return STATUS_LABELS[status as OrderStatus] ?? status; }
  getStatusColor(status: string) { return STATUS_COLORS[status as OrderStatus] ?? '#94a3b8'; }

  isStepDone(currentStatus: string, step: string) {
    return STATUS_STEPS.indexOf(step as OrderStatus) < STATUS_STEPS.indexOf(currentStatus as OrderStatus);
  }

  getStepIndex(status: string) {
    const idx = STATUS_STEPS.indexOf(status as OrderStatus);
    return idx >= 0 ? idx + 1 : 1;
  }

  isUpdated(orderId: string) { return this.recentlyUpdated.has(orderId); }

  getPercent(count: number) {
    const total = this.orders().length;
    return total > 0 ? Math.round((count / total) * 100) : 0;
  }

  randomOrderId() { return `ORD-${Math.floor(Math.random() * 9000) + 1000}`; }

  stats() {
    const all = this.orders();
    return [
      { label: 'Total pedidos', count: all.length, color: '#e2e8f0', icon: '📦' },
      { label: 'Pendientes', count: all.filter(o => o.status === 'Pending').length, color: '#94a3b8', icon: '⏳' },
      { label: 'Preparando', count: all.filter(o => o.status === 'Preparing').length, color: '#f59e0b', icon: '🔧' },
      { label: 'En camino', count: all.filter(o => o.status === 'OutForDelivery').length, color: '#8b5cf6', icon: '🚚' },
      { label: 'Entregados', count: all.filter(o => o.status === 'Delivered').length, color: '#22c55e', icon: '✅' },
    ];
  }
}
