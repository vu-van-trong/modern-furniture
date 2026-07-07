import React, { useState, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { useCartStore } from '@/src/store/cartStore';
import { useToastStore } from '@/src/store/toastStore';
import ProductCard from '../components/ProductCard';
import { useProductStore } from '../store/productStore';

// 1. Định nghĩa mảng hiển thị cho UI Sidebar
const PRICE_FILTER_OPTIONS = [
  { id: 'p1', value: 'under-500', label: 'Dưới 500,000₫' },
  { id: 'p2', value: '500-1000', label: '500,000₫ - 1,000,000₫' },
  { id: 'p3', value: '1000-1500', label: '1,000,000₫ - 1,500,000₫' },
  { id: 'p4', value: '1500-5000', label: '1,500,000₫ - 5,000,000₫' },
  { id: 'p5', value: 'above-5000', label: 'Trên 5,000,000₫' },
];

// 2. Định nghĩa logic lọc giá (PRICE_FILTERS object) như yêu cầu
const PRICE_FILTERS: Record<string, (price: number) => boolean> = {
  'under-500': (price) => price < 500000,
  '500-1000': (price) => price >= 500000 && price <= 1000000,
  '1000-1500': (price) => price >= 1000000 && price <= 1500000,
  '1500-5000': (price) => price >= 1500000 && price <= 5000000,
  'above-5000': (price) => price > 5000000,
};

// 3. Định nghĩa danh sách màu sắc
const COLOR_FILTERS = ['#ef5777', '#ffd32a', '#d2dae2', '#3c40c6', '#0be881', '#f53b57', '#0fbcf9', '#000000', '#ffffff', '#ff3f34', '#a55eea', '#6ab04c', '#0c2461', '#f1a874'];

export default function Collection() {
  const products = useProductStore((state) => state.products);
  const addToCart = useCartStore((state) => state.addToCart);
  const showToast = useToastStore((state) => state.showToast);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roomQuery = searchParams.get('room');

  // Khai báo các State bị thiếu để quản lý bộ lọc
  const [selectedPriceRange, setSelectedPriceRange] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  // Logic lọc sản phẩm thời gian thực
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesRoom = !roomQuery || (product.room && product.room.includes(roomQuery));
      const matchesPrice = !selectedPriceRange || (PRICE_FILTERS[selectedPriceRange] && PRICE_FILTERS[selectedPriceRange](product.price));
      const matchesColor = !selectedColor || true; // Mặc định true nếu sản phẩm chưa có mảng màu cụ thể
      return matchesRoom && matchesPrice && matchesColor;
    });
  }, [products, roomQuery, selectedPriceRange, selectedColor]);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-gray-800">
      {/* Breadcrumb strip */}
      <div className="bg-[#f5f5f5] py-3">
        <div className="container mx-auto px-4 md:px-8">
          <nav className="flex items-center gap-2 text-[13px] text-gray-500">
            <Link to="/" className="hover:text-[#9c4533]">Trang chủ</Link>
            <ChevronRight size={12} />
            <Link to="/collections" className="hover:text-[#9c4533]">Danh mục</Link>
            <ChevronRight size={12} />
            <span className="text-[#9c4533]">Tất cả sản phẩm</span>
          </nav>
        </div>
      </div>

      <main className="flex-1 container mx-auto px-4 md:px-8 py-10">
        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* 🛠️ Sidebar Filters */}
          <aside className="w-full lg:w-[260px] shrink-0">
            <div className="space-y-8">
              {/* Thương hiệu */}
              <div>
                <h4 className="text-[14px] font-bold uppercase border-b-2 border-black pb-2 mb-4">Thương hiệu</h4>
                <label className="flex items-center gap-3 cursor-pointer group text-[13px]">
                  <input type="checkbox" className="w-4 h-4 rounded-sm border-gray-300 text-[#9c4533] focus:ring-[#9c4533]" />
                  <span className="group-hover:text-[#9c4533]">Khác</span>
                </label>
              </div>

              {/* Giá sản phẩm */}
              <div>
                <h4 className="text-[14px] font-bold uppercase border-b-2 border-black pb-2 mb-4">Giá sản phẩm</h4>
                <div className="space-y-3">
                  {PRICE_FILTER_OPTIONS.map((range) => (
                    <label key={range.id} className="flex items-center gap-3 cursor-pointer group text-[13px]">
                      <input 
                        type="checkbox" 
                        checked={selectedPriceRange === range.value}
                        onChange={() => setSelectedPriceRange(selectedPriceRange === range.value ? null : range.value)}
                        className="w-4 h-4 rounded-sm border-gray-300 text-[#9c4533] focus:ring-[#9c4533]" 
                      />
                      <span className={cn("transition-colors", selectedPriceRange === range.value ? "text-[#9c4533] font-bold" : "group-hover:text-[#9c4533]")}>{range.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Màu sắc */}
              <div>
                <h4 className="text-[14px] font-bold uppercase border-b-2 border-black pb-2 mb-4">Màu sắc</h4>
                <div className="flex flex-wrap gap-2">
                  {COLOR_FILTERS.map((color, i) => (
                    <button 
                      key={i} 
                      onClick={() => setSelectedColor(selectedColor === color ? null : color)}
                      className={cn(
                        "w-6 h-6 border transition-all active:scale-90",
                        selectedColor === color ? "ring-2 ring-black ring-offset-1 border-white" : "border-gray-200"
                      )}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              {/* Kích thước */}
              <div>
                <h4 className="text-[14px] font-bold uppercase border-b-2 border-black pb-2 mb-4">Kích thước</h4>
                <div className="flex flex-wrap gap-2">
                  {['S', 'M', 'L', 'XL'].map((size) => (
                    <button key={size} className="w-10 h-10 border border-gray-200 text-[12px] font-medium hover:border-black transition-colors">
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* 📦 Product Grid Content */}
          <div className="flex-1">
            <div className="flex justify-between items-end mb-8 border-b border-gray-100 pb-4">
              <h1 className="text-[28px] font-bold">Tất cả sản phẩm</h1>
              <div className="flex items-center gap-4">
                <div className="hidden md:flex items-center border border-gray-200 p-1">
                  <select className="bg-transparent border-none text-[13px] outline-none pr-8 cursor-pointer focus:ring-0">
                    <option>Mới nhất</option>
                    <option>Bán chạy nhất</option>
                    <option>Giá: Tăng dần</option>
                    <option>Giá: Giảm dần</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-12 min-h-[400px]">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={{
                    id: product.id,
                    title: product.title,
                    price: product.price,
                    comparePrice: product.comparePrice,
                    label: product.label,
                    soldOut: product.soldOut,
                    image: product.image,
                  }}
                />
              ))}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
