export type OrderStatus =
  | 'Pending'
  | 'Preparing'
  | 'Shipped'
  | 'OutForDelivery'
  | 'Delivered'
  | 'Cancelled';

export interface StatusEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface Order {
  id: string;
  orderId: string;
  customerName: string;
  product: string;
  status: OrderStatus;
  statusHistory: StatusEvent[];
  createdAt: string;
  updatedAt: string;
  estimatedDelivery: string;
}

export interface StatusUpdateEvent {
  orderId: string;
  status: OrderStatus;
  customerName: string;
  product: string;
  note: string;
  timestamp: string;
}

export const STATUS_STEPS: OrderStatus[] = [
  'Pending', 'Preparing', 'Shipped', 'OutForDelivery', 'Delivered'
];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  Pending: 'Pendiente',
  Preparing: 'Preparando',
  Shipped: 'Enviado',
  OutForDelivery: 'En camino',
  Delivered: 'Entregado',
  Cancelled: 'Cancelado'
};

export const STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: '#94a3b8',
  Preparing: '#f59e0b',
  Shipped: '#3b82f6',
  OutForDelivery: '#8b5cf6',
  Delivered: '#22c55e',
  Cancelled: '#ef4444'
};
