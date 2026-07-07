import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCartStore } from '../store/cartStore'; 
import { useToastStore } from '../store/toastStore';
import { cn } from '../lib/utils';

export interface Product {
  id: string;
  title: string;
  price: number;
  comparePrice?: number;
  label?: string;
  soldOut?: boolean;
  image: string;
}

interface ProductCardProps {
  key?: React.Key;
  product: Product;
  variant?: 'promo' | 'hot' | 'default';
}

const formatPrice = (value: number) =>
  new Intl.NumberFormat('vi-VN').format(value) + 'đ';

export default function ProductCard({ product, variant = 'default' }: ProductCardProps) {
  const addToCart = useCartStore((state) => state.addToCart);
  const showToast = useToastStore((state) => state.showToast);
  const navigate = useNavigate();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (product.soldOut) return;
    addToCart({ id: product.id, name: product.title, price: product.price, image: product.image, quantity: 1 });
    showToast('Đã thêm vào giỏ hàng');
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (product.soldOut) return;
    addToCart({ id: product.id, name: product.title, price: product.price, image: product.image, quantity: 1 });
    navigate('/checkout');
  };

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-[3px] border border-[#e5e0e0] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
      <Link to={`/product/${product.id}`} className="block relative min-w-0 overflow-hidden bg-[#f0f0f0]">
        <div className="relative min-w-0 overflow-hidden">
          <div className="relative aspect-[4/5] w-full flex items-center justify-center p-2 sm:p-3">
            {!product.soldOut && product.label && (
              <div className="absolute top-2 left-2 z-10 min-w-[42px] rounded-t-sm rounded-b-lg bg-[#e60012] px-1.5 py-1.5 text-center text-[10px] font-bold leading-tight text-white shadow-sm">
                <span className="block">Giảm</span>
                <span className="block font-black">{product.label}</span>
              </div>
            )}
            {product.soldOut && (
              <div className="absolute top-2 right-2 z-10 min-w-[42px] rounded-t-sm rounded-b-lg bg-[#9a9a9a] px-1.5 py-1.5 text-center text-[10px] font-bold uppercase leading-tight text-white shadow-sm">
                Hết hàng
              </div>
            )}
            <img
              src={product.image}
              alt={product.title}
              className="block max-h-[86%] max-w-full object-contain text-transparent transition-transform duration-700 group-hover:scale-110 select-none"
              onError={(event) => {
                event.currentTarget.style.visibility = 'hidden';
              }}
            />
            
            <div className="absolute bottom-0 left-0 w-full p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out bg-gradient-to-t from-black/60 to-transparent z-20 flex flex-col" onClick={(e) => e.preventDefault()}>
              <button onClick={handleAddToCart} disabled={product.soldOut} className={cn("bg-black text-white text-[11px] py-2 px-4 rounded font-medium hover:bg-neutral-800 transition-colors duration-200 w-full mb-2 uppercase tracking-wider flex items-center justify-center", product.soldOut && "opacity-50 cursor-not-allowed")}>
                {product.soldOut ? 'Hết hàng' : 'Thêm vào giỏ hàng'}
              </button>
              <button onClick={handleBuyNow} className="bg-white/90 text-neutral-800 text-[11px] py-2 px-4 rounded font-medium hover:bg-white transition-colors duration-200 w-full uppercase tracking-wider flex items-center justify-center">
                Mua ngay
              </button>
            </div>
          </div>
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-3 text-center">
        <h3 className="mb-2 min-h-[2.5rem] text-[13px] font-medium leading-snug text-[#1a1a1a] line-clamp-2 transition-colors group-hover:text-[#9c4533]">
          <Link to={`/product/${product.id}`} className="break-words hover:text-[#9c4533]">{product.title}</Link>
        </h3>
        <div className="mt-auto flex flex-col items-center">
          <span className={cn("text-[14px] font-bold", product.comparePrice ? "text-[#d60000]" : "text-gray-900")}>{formatPrice(product.price)}</span>
          {product.comparePrice && <span className="text-[12px] text-gray-400 line-through">{formatPrice(product.comparePrice)}</span>}
        </div>
      </div>
    </article>
  );
}
