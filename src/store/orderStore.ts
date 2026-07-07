import { create } from 'zustand';
import { api } from '@/src/lib/api';
import type { CartItem } from '@/src/store/cartStore';

export type OrderItem = CartItem;
export type OrderRecord = {
  id: string;
  userEmail: string;
  createdAt: string;
  items: OrderItem[];
  total: number;
  status: string;
};

type RawOrderItem = {
  id: string;
  productId: string;
  productName: string;
  image?: string;
  variant?: string;
  size?: string;
  unitPrice: number;
  quantity: number;
};
type RawOrder = {
  id: string;
  orderNumber: string;
  createdAt: string;
  total: number;
  status: string;
  items: RawOrderItem[];
};
type CreateOrderInput = {
  customerName: string;
  phone: string;
  address: string;
  couponCode?: string;
  items: CartItem[];
};

const statusLabel: Record<string, string> = {
  PENDING: 'Đang xử lý',
  CONFIRMED: 'Đã xác nhận',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};

const normalizeOrder = (order: RawOrder): OrderRecord => ({
  id: order.orderNumber,
  userEmail: '',
  createdAt: order.createdAt,
  total: order.total,
  status: statusLabel[order.status] ?? order.status,
  items: order.items.map((item) => ({
    id: item.productId,
    name: item.productName,
    image: item.image,
    variant: item.variant,
    size: item.size,
    price: item.unitPrice,
    quantity: item.quantity,
  })),
});

type OrderState = {
  orders: OrderRecord[];
  isLoading: boolean;
  error: string;
  createOrder: (input: CreateOrderInput) => Promise<OrderRecord>;
  loadOrders: () => Promise<void>;
  loadOrder: (id: string) => Promise<OrderRecord | undefined>;
  getOrderById: (id: string) => OrderRecord | undefined;
};

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  isLoading: false,
  error: '',
  createOrder: async (input) => {
    set({ isLoading: true, error: '' });
    try {
      const { order } = await api<{ order: RawOrder }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: input.customerName,
          phone: input.phone,
          address: input.address,
          couponCode: input.couponCode || undefined,
          items: input.items.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
            variant: item.variant,
            size: item.size,
          })),
        }),
      });
      const normalized = normalizeOrder(order);
      set({ orders: [normalized, ...get().orders] });
      return normalized;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể tạo đơn hàng';
      set({ error: message });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },
  loadOrders: async () => {
    set({ isLoading: true, error: '' });
    try {
      const { orders } = await api<{ orders: RawOrder[] }>('/api/orders');
      set({ orders: orders.map(normalizeOrder) });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Không thể tải đơn hàng' });
    } finally {
      set({ isLoading: false });
    }
  },
  loadOrder: async (id) => {
    try {
      const { order } = await api<{ order: RawOrder }>(`/api/orders/${encodeURIComponent(id)}`);
      const normalized = normalizeOrder(order);
      set({ orders: [normalized, ...get().orders.filter((item) => item.id !== normalized.id)] });
      return normalized;
    } catch {
      return undefined;
    }
  },
  getOrderById: (id) => get().orders.find((order) => order.id === id),
}));
