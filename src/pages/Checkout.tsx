import React, { useMemo, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useCartStore } from '@/src/store/cartStore';
import { useOrderStore } from '@/src/store/orderStore';
import { useAuthStore } from '@/src/store/authStore';
import { api, ApiError } from '@/src/lib/api';

const SELECTED_COUPON_KEY = 'mf_selected_coupon';

type CheckoutField = 'customerName' | 'phone' | 'address';
type CheckoutErrors = Partial<Record<CheckoutField | 'form', string>>;

const fieldClass = (hasError: boolean, extra = '') =>
  `h-12 px-4 bg-gray-50 border transition-all focus:outline-none focus:bg-white ${hasError ? 'border-red-500 focus:border-red-600' : 'border-gray-100 focus:border-[#9c4533]'} ${extra}`;

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-2 text-xs font-bold text-red-600">{message}</p> : null;

export default function Checkout() {
  const navigate = useNavigate();
  const { items, clearCart } = useCartStore();
  const createOrder = useOrderStore((state) => state.createOrder);
  const isCreatingOrder = useOrderStore((state) => state.isLoading);
  const currentUser = useAuthStore((state) => state.currentUser);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [discount, setDiscount] = useState(0);
  const [errors, setErrors] = useState<CheckoutErrors>({});

  const formatPrice = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}đ`;

  useEffect(() => {
    if (!currentUser) return;

    setCustomerName(currentUser.fullName || '');
    setPhone(currentUser.phone || '');
    const defaultAddress = currentUser.addresses?.find((addr) => addr.isDefault) || currentUser.addresses?.[0];
    setAddress(defaultAddress?.fullAddress || '');
  }, [currentUser]);

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);
  const selectedCoupon = localStorage.getItem(SELECTED_COUPON_KEY)?.trim().toUpperCase() || '';

  useEffect(() => {
    if (!selectedCoupon || subtotal <= 0) {
      setDiscount(0);
      return;
    }
    void api<{ discount: number }>('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code: selectedCoupon, subtotal }),
    })
      .then((result) => setDiscount(result.discount))
      .catch(() => setDiscount(0));
  }, [selectedCoupon, subtotal]);

  const finalTotal = Math.max(0, subtotal - discount);

  const validate = () => {
    const nextErrors: CheckoutErrors = {};
    const nameValue = customerName.trim();
    const phoneValue = phone.trim();
    const addressValue = address.trim();

    if (!nameValue) nextErrors.customerName = 'Vui lòng nhập họ và tên.';
    else if (nameValue.length < 2) nextErrors.customerName = 'Họ tên phải có ít nhất 2 ký tự.';

    if (!phoneValue) nextErrors.phone = 'Vui lòng nhập số điện thoại.';
    else if (!/^[0-9+\-\s()]{8,20}$/.test(phoneValue)) nextErrors.phone = 'Số điện thoại không hợp lệ.';

    if (!addressValue) nextErrors.address = 'Vui lòng nhập địa chỉ nhận hàng.';
    else if (addressValue.length < 10) nextErrors.address = 'Địa chỉ quá ngắn, vui lòng nhập rõ số nhà, đường/xã/phường.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    if (items.length === 0) return;

    if (!currentUser) {
      setErrors({ form: 'Vui lòng đăng nhập để tiếp tục đặt hàng.' });
      navigate('/login');
      return;
    }

    if (!validate()) return;

    try {
      const order = await createOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        couponCode: selectedCoupon || undefined,
        items,
      });
      localStorage.setItem('last_order_id', order.id);
      localStorage.removeItem('furniture_cart');
      localStorage.removeItem(SELECTED_COUPON_KEY);
      clearCart();
      navigate('/thank-you', { replace: true, state: { orderId: order.id } });
    } catch (error) {
      if (error instanceof ApiError && error.errors.length > 0) {
        const apiErrors: CheckoutErrors = {};
        for (const item of error.errors) {
          if (item.path === 'customerName' || item.path === 'phone' || item.path === 'address') {
            apiErrors[item.path] = item.message;
          }
        }
        setErrors(Object.keys(apiErrors).length > 0 ? apiErrors : { form: error.message });
        return;
      }
      setErrors({ form: error instanceof Error ? error.message : 'Không thể tạo đơn hàng' });
    }
  };

  if (!items.length) {
    return (
      <div className="min-h-screen bg-white flex flex-col font-sans text-gray-800">
        <div className="bg-[#f5f5f5] py-3">
          <div className="container mx-auto px-4 md:px-8">
            <nav className="flex items-center gap-2 text-[13px] text-gray-500">
              <Link to="/" className="hover:text-[#9c4533]">Trang chủ</Link>
              <ChevronRight size={12} />
              <span className="text-[#9c4533]">Thanh toán</span>
            </nav>
          </div>
        </div>
        <main className="flex-1 container mx-auto px-4 md:px-8 py-24 text-center">
          <h1 className="text-3xl font-bold uppercase tracking-tight mb-4">Chưa có sản phẩm để thanh toán</h1>
          <p className="text-gray-500 mb-10 leading-relaxed">Giỏ hàng của bạn đang trống. Hãy thêm sản phẩm trước khi thanh toán.</p>
          <Link to="/collections/all" className="bg-[#9c4533] text-white px-12 py-5 font-bold uppercase tracking-widest hover:bg-black transition-all shadow-xl shadow-[#9c4533]/20 inline-block">
            Tiếp tục mua sắm
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-gray-800">
      <div className="bg-[#f5f5f5] py-3">
        <div className="container mx-auto px-4 md:px-8">
          <nav className="flex items-center gap-2 text-[13px] text-gray-500">
            <Link to="/" className="hover:text-[#9c4533]">Trang chủ</Link>
            <ChevronRight size={12} />
            <Link to="/cart" className="hover:text-[#9c4533]">Giỏ hàng</Link>
            <ChevronRight size={12} />
            <span className="text-[#9c4533]">Thanh toán</span>
          </nav>
        </div>
      </div>

      <main className="flex-1 container mx-auto px-4 md:px-8 py-16">
        <h1 className="text-[32px] md:text-[40px] font-bold uppercase tracking-tighter mb-12">Thanh toán</h1>

        <div className="flex flex-col lg:flex-row gap-12">
          <form onSubmit={handlePlaceOrder} className="flex-1 space-y-8" noValidate>
            <div>
              <h2 className="text-lg font-bold uppercase tracking-widest mb-4">Thông tin nhận hàng</h2>
              {errors.form && <div className="mb-4 border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{errors.form}</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <input
                    value={customerName}
                    onChange={(event) => {
                      setCustomerName(event.target.value);
                      setErrors((current) => ({ ...current, customerName: undefined, form: undefined }));
                    }}
                    placeholder="Họ và tên"
                    className={fieldClass(Boolean(errors.customerName))}
                    aria-invalid={Boolean(errors.customerName)}
                  />
                  <FieldError message={errors.customerName} />
                </div>
                <div>
                  <input
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      setErrors((current) => ({ ...current, phone: undefined, form: undefined }));
                    }}
                    placeholder="Số điện thoại"
                    className={fieldClass(Boolean(errors.phone))}
                    aria-invalid={Boolean(errors.phone)}
                  />
                  <FieldError message={errors.phone} />
                </div>
                <div className="md:col-span-2">
                  <input
                    value={address}
                    onChange={(event) => {
                      setAddress(event.target.value);
                      setErrors((current) => ({ ...current, address: undefined, form: undefined }));
                    }}
                    placeholder="Địa chỉ"
                    className={fieldClass(Boolean(errors.address), 'w-full')}
                    aria-invalid={Boolean(errors.address)}
                  />
                  <FieldError message={errors.address} />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-8">
              <button type="submit" disabled={isCreatingOrder} className="w-full bg-[#9c4533] disabled:opacity-60 text-white py-5 font-bold uppercase tracking-[0.2em] hover:bg-black transition-all shadow-xl shadow-[#9c4533]/20">
                {isCreatingOrder ? 'Đang tạo đơn...' : 'Đặt hàng'}
              </button>
              <div className="mt-4 text-center">
                <Link to="/cart" className="text-sm font-bold uppercase tracking-widest border-b-2 border-black pb-1 hover:text-[#9c4533] hover:border-[#9c4533] transition-all">
                  Quay lại giỏ hàng
                </Link>
              </div>
            </div>
          </form>

          <aside className="w-full lg:w-[420px] shrink-0">
            <div className="bg-[#f9f9f9] p-8 md:p-10 sticky top-32 space-y-6">
              <div className="bg-white border border-gray-100 rounded-sm p-6 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden border border-gray-200 bg-gray-100 flex items-center justify-center text-xl font-bold text-gray-500">
                    {currentUser?.avatar ? <img src={currentUser.avatar} alt={currentUser.fullName || 'Avatar'} className="w-full h-full object-cover" /> : (currentUser?.fullName || 'K').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">{currentUser?.fullName || 'Khách hàng'}</p>
                    <p className="text-xs text-gray-500">{currentUser?.email || 'Chưa đăng nhập'}</p>
                    <p className="text-xs text-gray-500">{currentUser?.phone || 'Chưa có số điện thoại'}</p>
                  </div>
                </div>
                {!currentUser && (
                  <div className="mt-4 text-sm text-gray-500">
                    Vui lòng <Link to="/login" className="font-bold text-[#9c4533] underline">đăng nhập</Link> để đồng bộ thông tin tài khoản.
                  </div>
                )}
              </div>

              <div className="bg-white border border-gray-100 p-6 rounded-sm shadow-sm">
                <h3 className="text-xl font-bold uppercase tracking-widest mb-4 border-b border-gray-200 pb-4">Đơn hàng</h3>

                <div className="space-y-4 max-h-[360px] overflow-auto pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-start gap-4">
                      <div className="h-16 w-16 shrink-0 bg-white border border-gray-200 overflow-hidden">
                        {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : null}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-gray-900">{item.name}</div>
                        <div className="text-[12px] text-gray-500 mt-1">
                          SL: <span className="font-semibold text-gray-800">{item.quantity}</span>
                          {item.variant ? <span className="ml-2">• {item.variant}</span> : null}
                          {item.size ? <span className="ml-2">• Size {item.size}</span> : null}
                        </div>
                      </div>
                      <div className="text-sm font-bold text-[#9c4533] tabular-nums">{formatPrice(item.price * item.quantity)}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 pt-8 border-t border-gray-200 space-y-3 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">Tạm tính</span>
                    <span className="font-bold">{formatPrice(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between items-center text-red-500">
                      <span className="font-medium italic">Giảm giá ({selectedCoupon})</span>
                      <span className="font-bold">-{formatPrice(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">Phí vận chuyển</span>
                    <span className="text-green-600 font-bold">Miễn phí</span>
                  </div>
                  <div className="flex justify-between items-center text-lg pt-2">
                    <span className="font-bold uppercase tracking-widest">Tổng cộng</span>
                    <span className="font-extrabold text-[#9c4533] text-2xl">{formatPrice(finalTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
