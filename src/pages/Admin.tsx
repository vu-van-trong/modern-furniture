import { useCallback, useEffect, useMemo, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { Boxes, ClipboardList, LayoutDashboard, PackageCheck, ReceiptText, Search, Users, X } from 'lucide-react';
import { api } from '@/src/lib/api';

type Summary = { products: number; customers: number; orders: number; revenue: number };
type AdminProduct = {
  id: string;
  title: string;
  price: number;
  comparePrice?: number | null;
  stock: number;
  soldOut: boolean;
  isActive: boolean;
  image?: string;
  description?: string;
  category?: { id: string; name: string; slug: string } | null;
};
type AdminOrderItem = {
  id: string;
  productName: string;
  image?: string | null;
  variant?: string | null;
  size?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal?: number;
};
type AdminOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  subtotal: number;
  discount: number;
  total: number;
  couponCode?: string | null;
  status: string;
  createdAt: string;
  items: AdminOrderItem[];
  user?: { email: string; fullName: string };
};
type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt: string;
  _count: { orders: number; addresses: number };
};
type ProductForm = {
  title: string;
  price: string;
  comparePrice: string;
  stock: string;
  image: string;
  categoryName: string;
  description: string;
};
type AdminTab = 'overview' | 'products' | 'orders' | 'users';

const statuses = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED'];
const statusLabels: Record<string, string> = {
  PENDING: 'Chờ xử lý',
  CONFIRMED: 'Đã xác nhận',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};
const productImageFallback = 'https://placehold.co/160x160/f5f5f5/9ca3af?text=No+Image';
const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}đ`;
const emptyProductForm: ProductForm = {
  title: '',
  price: '',
  comparePrice: '',
  stock: '100',
  image: '',
  categoryName: '',
  description: '',
};

const productToForm = (product: AdminProduct): ProductForm => ({
  title: product.title,
  price: String(product.price),
  comparePrice: product.comparePrice ? String(product.comparePrice) : '',
  stock: String(product.stock),
  image: product.image ?? '',
  categoryName: product.category?.name ?? '',
  description: product.description ?? '',
});

const formToPayload = (form: ProductForm) => ({
  title: form.title.trim(),
  price: Number(form.price),
  comparePrice: form.comparePrice ? Number(form.comparePrice) : null,
  stock: Number(form.stock || 0),
  image: form.image.trim(),
  categoryName: form.categoryName.trim() || undefined,
  categoryPath: '/collections/all',
  description: form.description.trim() || `<p>${form.title.trim()}</p>`,
});

export default function Admin() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState('');
  const [productForm, setProductForm] = useState<ProductForm>(emptyProductForm);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [editForm, setEditForm] = useState<ProductForm>(emptyProductForm);
  const [isCreating, setIsCreating] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [productQuery, setProductQuery] = useState('');
  const [orderQuery, setOrderQuery] = useState('');

  const filteredProducts = useMemo(() => {
    const query = productQuery.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      [product.title, product.id, product.category?.name ?? ''].some((value) => value.toLowerCase().includes(query)),
    );
  }, [products, productQuery]);

  const filteredOrders = useMemo(() => {
    const query = orderQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = orderFilter === 'ALL' || order.status === orderFilter;
      const matchesQuery =
        !query ||
        [order.orderNumber, order.customerName, order.phone, order.address, order.user?.email ?? ''].some((value) =>
          value.toLowerCase().includes(query),
        );
      return matchesStatus && matchesQuery;
    });
  }, [orders, orderFilter, orderQuery]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryResult, productResult, orderResult, userResult] = await Promise.all([
        api<Summary>('/api/admin/summary'),
        api<{ products: AdminProduct[] }>('/api/admin/products'),
        api<{ orders: AdminOrder[] }>('/api/admin/orders'),
        api<{ users: AdminUser[] }>('/api/admin/users'),
      ]);
      setSummary(summaryResult);
      setProducts(productResult.products);
      setOrders(orderResult.orders);
      setUsers(userResult.users);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Không thể tải dữ liệu quản trị');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateProduct = async (id: string, data: Partial<AdminProduct> & { categoryName?: string }) => {
    try {
      const { product } = await api<{ product: AdminProduct }>(`/api/admin/products/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      setProducts((items) => items.map((item) => (item.id === id ? { ...item, ...product } : item)));
      return product;
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Cập nhật sản phẩm thất bại');
      return null;
    }
  };

  const createProduct = async (event: FormEvent) => {
    event.preventDefault();
    setIsCreating(true);
    setError('');
    try {
      const { product } = await api<{ product: AdminProduct }>('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(formToPayload(productForm)),
      });
      setProducts((items) => [product, ...items]);
      setProductForm(emptyProductForm);
      setSummary((current) => current ? { ...current, products: current.products + 1 } : current);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Tạo sản phẩm thất bại');
    } finally {
      setIsCreating(false);
    }
  };

  const openEditProduct = (product: AdminProduct) => {
    setEditingProduct(product);
    setEditForm(productToForm(product));
    setError('');
  };

  const saveEditProduct = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingProduct) return;
    setIsSavingEdit(true);
    setError('');
    const updated = await updateProduct(editingProduct.id, formToPayload(editForm));
    if (updated) {
      setEditingProduct(null);
      setEditForm(emptyProductForm);
    }
    setIsSavingEdit(false);
  };

  const hideProduct = async (id: string) => {
    if (!window.confirm('Ẩn sản phẩm này khỏi shop?')) return;
    try {
      const { product } = await api<{ product: AdminProduct }>(`/api/admin/products/${id}`, { method: 'DELETE' });
      setProducts((items) => items.map((item) => (item.id === id ? { ...item, ...product } : item)));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Ẩn sản phẩm thất bại');
    }
  };

  const deleteProductPermanently = async (id: string) => {
    if (!window.confirm('Xóa vĩnh viễn sản phẩm này? Hành động này không thể hoàn tác.')) return;
    try {
      await api(`/api/admin/products/${id}/permanent`, { method: 'DELETE' });
      setProducts((items) => items.filter((item) => item.id !== id));
      setSummary((current) => current ? { ...current, products: Math.max(0, current.products - 1) } : current);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Xóa sản phẩm thất bại');
    }
  };

  const updateOrderStatus = async (id: string, status: string) => {
    try {
      const { order } = await api<{ order: AdminOrder }>(`/api/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setOrders((items) => items.map((item) => (item.id === id ? { ...item, status: order.status } : item)));
      setSelectedOrder((current) => current && current.id === id ? { ...current, status: order.status } : current);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Cập nhật đơn hàng thất bại');
    }
  };

  const updateUserRole = async (id: string, role: AdminUser['role']) => {
    try {
      const previousRole = users.find((item) => item.id === id)?.role;
      const { user } = await api<{ user: AdminUser }>(`/api/admin/users/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setUsers((items) => items.map((item) => (item.id === id ? { ...item, ...user } : item)));
      setSummary((current) => {
        if (!current || !previousRole || previousRole === role) return current;
        const delta = role === 'CUSTOMER' ? 1 : -1;
        return { ...current, customers: Math.max(0, current.customers + delta) };
      });
    } catch (roleError) {
      setError(roleError instanceof Error ? roleError.message : 'Cập nhật quyền người dùng thất bại');
    }
  };

  if (loading) {
    return <div className="min-h-[60vh] flex items-center justify-center text-gray-500">Đang tải trang quản trị...</div>;
  }

  const cards = [
    { label: 'Sản phẩm', value: summary?.products ?? 0, icon: Boxes },
    { label: 'Khách hàng', value: summary?.customers ?? 0, icon: Users },
    { label: 'Đơn hàng', value: summary?.orders ?? 0, icon: ReceiptText },
    { label: 'Doanh thu', value: money(summary?.revenue ?? 0), icon: PackageCheck },
  ];

  const tabs = [
    { id: 'overview' as const, label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'products' as const, label: 'Sản phẩm', icon: Boxes },
    { id: 'orders' as const, label: 'Đơn hàng', icon: ClipboardList },
    { id: 'users' as const, label: 'Khách hàng', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[#f7f5f2] px-4 py-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#9c4533]">Modern Furniture</p>
            <h1 className="mt-2 text-4xl font-black">Quản trị cửa hàng</h1>
          </div>
          <button onClick={() => void load()} className="border bg-white px-5 py-3 text-xs font-black uppercase tracking-widest hover:bg-black hover:text-white">
            Tải lại dữ liệu
          </button>
        </div>

        {error && <div className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

        <div className="mb-8 grid gap-3 md:grid-cols-4">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center justify-center gap-3 border px-4 py-4 text-sm font-black uppercase tracking-widest transition ${activeTab === id ? 'bg-black text-white' : 'bg-white text-gray-600 hover:border-black hover:text-black'}`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>

        {(activeTab === 'overview' || activeTab === 'products') && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(({ label, value, icon: Icon }) => (
              <div key={label} className="bg-white p-6 shadow-sm">
                <Icon className="mb-5 text-[#9c4533]" />
                <p className="text-xs uppercase tracking-widest text-gray-400">{label}</p>
                <p className="mt-2 text-2xl font-black">{value}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'overview' && (
          <section className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-black uppercase tracking-wider">Đơn mới nhất</h2>
              <div className="space-y-3">
                {orders.slice(0, 5).map((order) => (
                  <button key={order.id} onClick={() => setSelectedOrder(order)} className="grid w-full gap-2 border p-4 text-left hover:border-[#9c4533] md:grid-cols-[1fr_auto]">
                    <div>
                      <p className="font-bold">{order.orderNumber}</p>
                      <p className="text-sm text-gray-500">{order.customerName} • {new Date(order.createdAt).toLocaleString('vi-VN')}</p>
                    </div>
                    <p className="font-black text-[#9c4533]">{money(order.total)}</p>
                  </button>
                ))}
                {orders.length === 0 && <p className="text-sm text-gray-500">Chưa có đơn hàng.</p>}
              </div>
            </div>

            <div className="bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-black uppercase tracking-wider">Sản phẩm cần chú ý</h2>
              <div className="space-y-3">
                {products.filter((product) => product.stock <= 5 || product.soldOut || !product.isActive).slice(0, 6).map((product) => (
                  <div key={product.id} className="flex items-center gap-4 border p-3">
                    <img src={product.image || productImageFallback} alt={product.title} className="h-14 w-14 object-cover" />
                    <div className="flex-1">
                      <p className="font-bold">{product.title}</p>
                      <p className="text-xs text-gray-500">Kho: {product.stock} • {product.isActive ? 'Công khai' : 'Đã ẩn'} • {product.soldOut ? 'Hết hàng' : 'Đang bán'}</p>
                    </div>
                    <button onClick={() => { setActiveTab('products'); openEditProduct(product); }} className="border px-3 py-2 text-xs font-bold">Sửa</button>
                  </div>
                ))}
                {products.every((product) => product.stock > 5 && !product.soldOut && product.isActive) && <p className="text-sm text-gray-500">Không có sản phẩm cần chú ý.</p>}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'products' && (
          <>
            <section className="mt-10 bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-xl font-black uppercase tracking-wider">Tạo sản phẩm</h2>
              <ProductFormFields form={productForm} setForm={setProductForm} onSubmit={createProduct} submitText={isCreating ? 'Đang tạo...' : 'Tạo mới'} disabled={isCreating} />
            </section>

            <section className="mt-10 bg-white p-6 shadow-sm">
              <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <h2 className="text-xl font-black uppercase tracking-wider">Sản phẩm</h2>
                <div className="relative w-full md:w-96">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input value={productQuery} onChange={(event) => setProductQuery(event.target.value)} className="w-full border bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#9c4533]" placeholder="Tìm theo tên, mã, danh mục..." />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1160px] text-left text-sm">
                  <thead className="border-b text-xs uppercase tracking-wider text-gray-400">
                    <tr>
                      <th className="p-3">Ảnh</th>
                      <th className="p-3">Tên</th>
                      <th className="p-3">Danh mục</th>
                      <th className="p-3">Giá</th>
                      <th className="p-3">Kho</th>
                      <th className="p-3">Trạng thái</th>
                      <th className="p-3">Hiển thị</th>
                      <th className="p-3">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product.id} className="border-b border-gray-100 align-middle">
                        <td className="p-3">
                          <img src={product.image || productImageFallback} alt={product.title} className="h-20 w-20 rounded-sm border bg-gray-50 object-cover shadow-sm" onError={(event) => { event.currentTarget.src = productImageFallback; }} />
                        </td>
                        <td className="p-3 font-semibold">{product.title}</td>
                        <td className="p-3 text-gray-500">{product.category?.name ?? 'Chưa phân loại'}</td>
                        <td className="p-3">{money(product.price)}</td>
                        <td className="p-3">{product.stock}</td>
                        <td className="p-3">
                          <button onClick={() => void updateProduct(product.id, { soldOut: !product.soldOut })} className={`px-3 py-2 text-xs font-bold ${product.soldOut ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                            {product.soldOut ? 'Hết hàng' : 'Đang bán'}
                          </button>
                        </td>
                        <td className="p-3">
                          <button onClick={() => void updateProduct(product.id, { isActive: !product.isActive })} className="border px-3 py-2 text-xs font-bold">
                            {product.isActive ? 'Công khai' : 'Đã ẩn'}
                          </button>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-2">
                            <button onClick={() => openEditProduct(product)} className="border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50">Sửa</button>
                            <button onClick={() => void hideProduct(product.id)} className="border border-orange-200 px-3 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50">Ẩn</button>
                            <button onClick={() => void deleteProductPermanently(product.id)} className="border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">Xóa</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {activeTab === 'users' && (
          <section className="mt-10 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-black uppercase tracking-wider">Người dùng</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b text-xs uppercase tracking-wider text-gray-400">
                  <tr><th className="p-3">Tên</th><th className="p-3">Email</th><th className="p-3">SĐT</th><th className="p-3">Đơn</th><th className="p-3">Địa chỉ</th><th className="p-3">Ngày tạo</th><th className="p-3">Quyền</th></tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-gray-100">
                      <td className="p-3 font-semibold">{user.fullName}</td>
                      <td className="p-3">{user.email}</td>
                      <td className="p-3">{user.phone}</td>
                      <td className="p-3">{user._count.orders}</td>
                      <td className="p-3">{user._count.addresses}</td>
                      <td className="p-3">{new Date(user.createdAt).toLocaleDateString('vi-VN')}</td>
                      <td className="p-3">
                        <select className="border p-2" value={user.role} onChange={(event) => void updateUserRole(user.id, event.target.value as AdminUser['role'])}>
                          <option value="CUSTOMER">CUSTOMER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="mt-10 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <h2 className="text-xl font-black uppercase tracking-wider">Đơn hàng</h2>
              <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input value={orderQuery} onChange={(event) => setOrderQuery(event.target.value)} className="w-full border bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#9c4533] md:w-96" placeholder="Tìm mã đơn, khách, SĐT, địa chỉ..." />
                </div>
                <select className="border p-3 text-sm font-bold" value={orderFilter} onChange={(event) => setOrderFilter(event.target.value)}>
                  <option value="ALL">Tất cả trạng thái</option>
                  {statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                </select>
              </div>
            </div>
            {filteredOrders.length === 0 ? <p className="text-gray-500">Chưa có đơn hàng phù hợp.</p> : (
              <div className="space-y-3">
                {filteredOrders.map((order) => (
                  <div key={order.id} className="grid gap-4 border p-4 md:grid-cols-[1.4fr_1fr_1fr_auto_auto_auto] md:items-center">
                    <button onClick={() => setSelectedOrder(order)} className="flex items-center gap-4 text-left">
                      <div className="flex -space-x-3">
                        {order.items.slice(0, 3).map((item) => (
                          <img
                            key={item.id}
                            src={item.image || productImageFallback}
                            alt={item.productName}
                            className="h-14 w-14 rounded border-2 border-white bg-gray-50 object-cover shadow-sm"
                            onError={(event) => {
                              event.currentTarget.src = productImageFallback;
                            }}
                          />
                        ))}
                        {order.items.length > 3 && (
                          <span className="flex h-14 w-14 items-center justify-center rounded border-2 border-white bg-gray-100 text-xs font-black text-gray-500 shadow-sm">
                            +{order.items.length - 3}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="font-bold">{order.orderNumber}</p>
                        <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleString('vi-VN')}</p>
                      </div>
                    </button>
                    <div className="text-sm">
                      <p className="font-bold">{order.items[0]?.productName ?? 'Không có sản phẩm'}</p>
                      <p className="text-xs text-gray-500">
                        {order.items.length} sản phẩm
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold">{order.customerName}</p>
                      <p className="text-xs text-gray-500">{order.phone}</p>
                    </div>
                    <p className="font-bold text-[#9c4533]">{money(order.total)}</p>
                    <select className="border p-2" value={order.status} onChange={(event) => void updateOrderStatus(order.id, event.target.value)}>
                      {statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                    </select>
                    <button onClick={() => setSelectedOrder(order)} className="border px-3 py-2 text-xs font-bold hover:bg-black hover:text-white">Chi tiết</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {editingProduct && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/60 px-4 py-8">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between border-b pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#9c4533]">Chỉnh sửa sản phẩm</p>
                <h3 className="mt-1 text-2xl font-black">{editingProduct.title}</h3>
              </div>
              <button onClick={() => setEditingProduct(null)} className="rounded-full border p-2 hover:bg-gray-50"><X size={20} /></button>
            </div>
            <ProductFormFields form={editForm} setForm={setEditForm} onSubmit={saveEditProduct} submitText={isSavingEdit ? 'Đang lưu...' : 'Lưu thay đổi'} disabled={isSavingEdit} />
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/60 px-4 py-8">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between border-b pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#9c4533]">Chi tiết đơn hàng</p>
                <h3 className="mt-1 text-2xl font-black">{selectedOrder.orderNumber}</h3>
                <p className="mt-1 text-sm text-gray-500">{new Date(selectedOrder.createdAt).toLocaleString('vi-VN')}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="rounded-full border p-2 hover:bg-gray-50"><X size={20} /></button>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="border p-4">
                <h4 className="mb-3 font-black uppercase tracking-widest">Khách nhận hàng</h4>
                <p className="font-bold">{selectedOrder.customerName}</p>
                <p className="text-sm text-gray-600">{selectedOrder.phone}</p>
                <p className="mt-3 text-sm leading-relaxed text-gray-600">{selectedOrder.address}</p>
                {selectedOrder.user?.email && <p className="mt-3 text-xs text-gray-400">Tài khoản: {selectedOrder.user.email}</p>}
              </div>

              <div className="border p-4">
                <h4 className="mb-3 font-black uppercase tracking-widest">Trạng thái</h4>
                <select className="w-full border p-3 font-bold" value={selectedOrder.status} onChange={(event) => void updateOrderStatus(selectedOrder.id, event.target.value)}>
                  {statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                </select>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between"><span>Tạm tính</span><b>{money(selectedOrder.subtotal)}</b></div>
                  <div className="flex justify-between"><span>Giảm giá {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ''}</span><b>-{money(selectedOrder.discount ?? 0)}</b></div>
                  <div className="flex justify-between border-t pt-2 text-lg"><span className="font-black">Tổng</span><b className="text-[#9c4533]">{money(selectedOrder.total)}</b></div>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="mb-3 font-black uppercase tracking-widest">Sản phẩm trong đơn</h4>
              <div className="space-y-3">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="flex gap-4 border p-3">
                    <img src={item.image || productImageFallback} alt={item.productName} className="h-16 w-16 object-cover" />
                    <div className="flex-1">
                      <p className="font-bold">{item.productName}</p>
                      <p className="text-xs text-gray-500">
                        SL: {item.quantity}
                        {item.variant ? ` • ${item.variant}` : ''}
                        {item.size ? ` • Size ${item.size}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{money(item.unitPrice)}</p>
                      <p className="text-xs text-gray-500">Tổng dòng: {money(item.lineTotal ?? item.unitPrice * item.quantity)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProductFormFields({
  form,
  setForm,
  onSubmit,
  submitText,
  disabled,
}: {
  form: ProductForm;
  setForm: Dispatch<SetStateAction<ProductForm>>;
  onSubmit: (event: FormEvent) => void;
  submitText: string;
  disabled: boolean;
}) {
  return (
    <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <input required value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="border p-3 text-sm" placeholder="Tên sản phẩm" />
      <input required type="number" min="0" value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} className="border p-3 text-sm" placeholder="Giá" />
      <input type="number" min="0" value={form.comparePrice} onChange={(event) => setForm((current) => ({ ...current, comparePrice: event.target.value }))} className="border p-3 text-sm" placeholder="Giá gốc" />
      <input type="number" min="0" value={form.stock} onChange={(event) => setForm((current) => ({ ...current, stock: event.target.value }))} className="border p-3 text-sm" placeholder="Tồn kho" />
      <input required type="url" value={form.image} onChange={(event) => setForm((current) => ({ ...current, image: event.target.value }))} className="border p-3 text-sm md:col-span-2" placeholder="URL ảnh sản phẩm" />
      <input value={form.categoryName} onChange={(event) => setForm((current) => ({ ...current, categoryName: event.target.value }))} className="border p-3 text-sm" placeholder="Danh mục" />
      <button type="submit" disabled={disabled} className="bg-[#9c4533] px-5 py-3 text-sm font-bold uppercase tracking-widest text-white disabled:opacity-60">{submitText}</button>
      {form.image && (
        <div className="flex items-center gap-4 border border-dashed border-gray-200 bg-gray-50 p-3 md:col-span-2 lg:col-span-4">
          <img src={form.image} alt="Preview sản phẩm" className="h-24 w-24 border bg-white object-cover" onError={(event) => { event.currentTarget.src = productImageFallback; }} />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Preview ảnh</p>
            <p className="mt-1 text-sm text-gray-600">Nếu ảnh hiện ở đây thì sản phẩm sẽ hiển thị ảnh đúng trong danh sách.</p>
          </div>
        </div>
      )}
      <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="min-h-28 border p-3 text-sm md:col-span-2 lg:col-span-4" placeholder="Mô tả sản phẩm" />
    </form>
  );
}
