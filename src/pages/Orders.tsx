import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useOrderStore, OrderRecord } from '@/src/store/orderStore';
import { formatCurrency } from '@/src/lib/utils';

export default function Orders() {
  const orders = useOrderStore((state) => state.orders);
  const loadOrders = useOrderStore((state) => state.loadOrders);
  const isLoading = useOrderStore((state) => state.isLoading);
  const filteredOrders = orders;

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  if (isLoading && filteredOrders.length === 0) {
    return <div className="min-h-[60vh] flex items-center justify-center text-gray-500">Đang tải đơn hàng...</div>;
  }

  if (filteredOrders.length === 0) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center py-20 px-4">
        <div className="max-w-2xl w-full text-center bg-white border border-gray-100 shadow-sm rounded-sm p-10">
          <h1 className="text-3xl font-bold mb-4">Bạn chưa có đơn hàng nào</h1>
          <p className="text-gray-500 mb-8">Tất cả đơn hàng sẽ được lưu lại ở đây sau khi bạn đặt thành công.</p>
          <Link to="/collections/all" className="inline-block bg-[#9c4533] text-white px-8 py-4 rounded-sm uppercase tracking-[0.2em] font-bold hover:bg-black transition-all">
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f6] py-20 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="mb-10 text-center">
          <p className="text-sm text-[#8a4a37] uppercase tracking-[0.3em] mb-2">Lịch sử đơn hàng</p>
          <h1 className="text-4xl font-bold">Đơn hàng của tôi</h1>
        </div>

        <div className="space-y-6">
          {filteredOrders.map((order: OrderRecord) => (
            <div key={order.id} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-[0.2em] mb-2">Mã đơn hàng</p>
                  <p className="font-bold text-lg">{order.id}</p>
                </div>
                <div className="text-sm text-gray-500">
                  <p>Ngày tạo: {new Date(order.createdAt).toLocaleString('vi-VN')}</p>
                  <p>Trạng thái: <span className="font-semibold text-[#8a4a37]">{order.status}</span></p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-400">Tổng</p>
                  <p className="font-bold text-xl text-[#8a4a37]">{formatCurrency(order.total)}</p>
                </div>
              </div>

              <div className="mt-6 border-t border-gray-100 pt-4">
                <div className="mb-4 flex flex-col gap-1 text-sm text-gray-600 sm:flex-row sm:items-center sm:justify-between">
                  <div>Số mặt hàng: {order.items.reduce((sum, item) => sum + item.quantity, 0)}</div>
                  <div>Chi tiết đơn hàng: {order.items.length} sản phẩm</div>
                </div>

                <div className="max-h-[184px] space-y-3 overflow-y-auto pr-2">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3 rounded-md border border-gray-100 bg-[#fbfaf8] p-3 sm:grid-cols-[72px_1fr_auto] sm:gap-4"
                    >
                      <div className="h-16 w-16 overflow-hidden rounded-md border border-gray-100 bg-white sm:h-[72px] sm:w-[72px]">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase tracking-widest text-gray-300">
                            No image
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-900">{item.name}</p>
                        <p className="mt-1 text-xs text-gray-500">Số lượng: {item.quantity}</p>
                        {item.variant && <p className="text-xs text-gray-500">Màu: {item.variant}</p>}
                        {item.size && <p className="text-xs text-gray-500">Kích thước: {item.size}</p>}
                      </div>

                      <div className="col-span-2 text-left text-sm font-bold text-[#8a4a37] sm:col-span-1 sm:text-right">
                        {formatCurrency(item.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
