import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, ShoppingBag, BookOpen } from 'lucide-react';
import { type CartItem } from '@/src/store/cartStore';
import { useOrderStore } from '@/src/store/orderStore';

function loadLastOrderItems(): CartItem[] {
  if (typeof window === 'undefined') return [];
  const savedOrder = localStorage.getItem('last_order_items');
  if (!savedOrder) return [];

  try {
    const parsed = JSON.parse(savedOrder);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadPersistedCartItems(): CartItem[] {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem('furniture_cart');
  if (!saved) return [];

  try {
    const parsed = JSON.parse(saved);
    const items = parsed?.state?.items ?? parsed?.items;
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export default function ThankYou() {
  const location = useLocation();
  const orderId = (location.state as { orderId?: string } | null)?.orderId || localStorage.getItem('last_order_id') || '';
  const order = useOrderStore((state) => state.getOrderById(orderId));
  const loadOrder = useOrderStore((state) => state.loadOrder);
  const passedOrder = (location.state as { orderedItems?: CartItem[] } | null)?.orderedItems;

  const [orderedItems] = useState<CartItem[]>(() => {
    if (order) return order.items;
    if (passedOrder?.length) return passedOrder;
    const lastOrder = loadLastOrderItems();
    if (lastOrder.length > 0) return lastOrder;
    return loadPersistedCartItems();
  });
  const displayItems = order?.items ?? orderedItems;

  useEffect(() => {
    if (orderId && !order) void loadOrder(orderId);
  }, [loadOrder, order, orderId]);

  const orderTotal = order ? order.total : displayItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const orderCode = order?.id || orderId || '#MF-202401';

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-6 py-20 font-sans">
      <div className="max-w-2xl w-full text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 ease-out">
        {/* 2. Biểu tượng (Icon) */}
        <div className="flex justify-center mb-10">
          <div className="w-20 h-20 rounded-full border border-[#8A4A37]/30 flex items-center justify-center bg-white shadow-sm">
            <Check size={36} className="text-[#8A4A37]" strokeWidth={1.5} />
          </div>
        </div>

        {/* 2. Tiêu đề (Headline) */}
        <h1 className="text-[24px] md:text-[32px] font-medium tracking-[0.3em] text-[#1a1a1a] mb-6 uppercase">
          Đặt hàng thành công!
        </h1>

        {/* 2. Lời nhắn (Message) */}
        <p className="text-[#555] text-base md:text-[17px] leading-relaxed mb-10 max-w-lg mx-auto">
          Cảm ơn bạn đã tin tưởng <span className="font-semibold text-[#1a1a1a]">Modern Furniture</span>. 
          Đơn hàng của bạn đã được tiếp nhận và đang trong quá trình xử lý thủ công bởi các nghệ nhân của chúng tôi.
        </p>

        {/* 2. Tóm tắt đơn hàng thực tế (Order Info) */}
        <div className="bg-white/50 border border-gray-200 rounded-lg p-6 mb-8 inline-block text-left min-w-[300px] shadow-sm">
          <div className="space-y-3">
            <div className="flex justify-between gap-8 text-[13px]">
              <span className="text-gray-400 uppercase tracking-wider">Mã đơn hàng</span>
              <span className="font-bold text-[#1a1a1a]">{orderCode}</span>
            </div>
            {order?.createdAt && (
              <div className="flex justify-between gap-8 text-[13px]">
                <span className="text-gray-400 uppercase tracking-wider">Ngày tạo</span>
                <span className="font-bold text-[#1a1a1a]">{new Date(order.createdAt).toLocaleString('vi-VN')}</span>
              </div>
            )}
            <div className="flex justify-between gap-8 text-[13px]">
              <span className="text-gray-400 uppercase tracking-wider">Trạng thái</span>
              <span className="font-bold text-[#1a1a1a]">{order?.status || 'Đang xử lý'}</span>
            </div>
            <div className="flex justify-between gap-8 text-[13px]">
              <span className="text-gray-400 uppercase tracking-wider">Phương thức</span>
              <span className="font-bold text-[#1a1a1a]">COD (Thanh toán khi nhận)</span>
            </div>
            <div className="flex justify-between gap-8 text-[13px]">
              <span className="text-gray-400 uppercase tracking-wider">Dự kiến giao</span>
              <span className="text-[#8A4A37] font-bold italic">2-3 ngày làm việc</span>
            </div>
          </div>
        </div>

        {displayItems.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 mb-12 shadow-sm text-left">
            <h2 className="text-lg font-bold uppercase tracking-widest mb-4">Sản phẩm đã đặt</h2>
            <div className="space-y-4 max-h-[520px] overflow-y-auto pr-2">
              {displayItems.slice(0, 4).map((item) => (
                <div key={item.id} className="grid grid-cols-[1fr_auto] gap-4 items-center border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-gray-50 border border-gray-100 overflow-hidden rounded-md">
                      {item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-300">No</div>}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{item.name}</p>
                      <p className="text-xs text-gray-500 mt-1">Số lượng: {item.quantity}</p>
                      {item.variant && <p className="text-xs text-gray-500">Màu: {item.variant}</p>}
                      {item.size && <p className="text-xs text-gray-500">Kích thước: {item.size}</p>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#8A4A37]">{new Intl.NumberFormat('vi-VN').format(item.price * item.quantity)}₫</p>
                  </div>
                </div>
              ))}
            </div>
            {displayItems.length > 4 && (
              <p className="mt-4 text-sm text-gray-500">Hiển thị 4 sản phẩm đầu tiên, còn {displayItems.length - 4} sản phẩm khác trong đơn hàng.</p>
            )}
            <div className="mt-6 pt-4 border-t border-gray-100 text-right">
              <p className="text-sm text-gray-500 uppercase tracking-widest mb-2">Tổng giá trị đơn hàng</p>
              <p className="text-xl font-bold text-[#8A4A37]">{new Intl.NumberFormat('vi-VN').format(orderTotal)}₫</p>
            </div>
          </div>
        )}

        {/* 3. NÚT HÀNH ĐỘNG (CTA BUTTONS) */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/"
            className="w-full sm:w-auto px-10 py-4 bg-[#8A4A37] text-white text-[13px] font-bold uppercase tracking-[0.2em] hover:bg-[#6D3929] transition-all duration-300 shadow-lg shadow-[#8A4A37]/20 flex items-center justify-center gap-2"
          >
            <ShoppingBag size={18} />
            Tiếp tục mua sắm
          </Link>
          <Link
            to="/orders"
            className="w-full sm:w-auto px-10 py-4 border border-gray-300 text-[#555] text-[13px] font-bold uppercase tracking-[0.2em] hover:border-[#8A4A37] hover:text-[#8A4A37] transition-all duration-300 flex items-center justify-center gap-2"
          >
            <BookOpen size={18} />
            Xem đơn hàng của tôi
          </Link>
        </div>

        <p className="mt-16 text-[11px] text-gray-400 uppercase tracking-widest">
          
        </p>
      </div>
    </div>
  );
}
