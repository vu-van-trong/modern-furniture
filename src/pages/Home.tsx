import React from 'react';
import HeroSlider from '../components/HeroSlider';
import CategoryBanners from '../components/CategoryBanners';
import ProductList from '../components/ProductList';
import PromotionBanners from '../components/PromotionBanners';
import AboutUs from '../components/AboutUs';
import BackToTop from '../components/BackToTop';
import { useProductStore } from '../store/productStore';

export default function Home() {
  const products = useProductStore((state) => state.products);
  const newProducts = products.slice(0, 5);
  const bestSellerProducts = products.slice(1, 7);
  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden font-quicksand">
      <main className="flex-1 overflow-x-hidden">
        <HeroSlider />
        <CategoryBanners />
        <ProductList 
          title="Sản phẩm mới" 
          products={newProducts} 
          link="/collections/frontpage" 
        />
        <PromotionBanners />
        <ProductList 
          title="Sản phẩm bán chạy" 
          products={bestSellerProducts} 
          link="/collections/onsale" 
        />
        <AboutUs />
      </main>
      <BackToTop />
    </div>
  );
}
