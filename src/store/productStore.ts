import { create } from 'zustand';
import { api } from '@/src/lib/api';
import { allProductsDB, type ProductFull } from '@/src/data/products';

type ProductState = {
  products: ProductFull[];
  isLoading: boolean;
  isRemote: boolean;
  loadProducts: () => Promise<void>;
};

type ApiProduct = Omit<ProductFull, 'category'> & {
  category: { name: string } | string | null;
};

const normalizeProduct = (product: ApiProduct): ProductFull => ({
  ...product,
  category:
    typeof product.category === 'string'
      ? product.category
      : product.category?.name ?? 'Tất cả sản phẩm',
  images: Array.isArray(product.images) ? product.images : [],
  variants: Array.isArray(product.variants) ? product.variants : [],
  room: Array.isArray(product.room) ? product.room : [],
});

export const useProductStore = create<ProductState>((set) => ({
  products: allProductsDB,
  isLoading: false,
  isRemote: false,
  loadProducts: async () => {
    set({ isLoading: true });
    try {
      const result = await api<{ products: ApiProduct[] }>('/api/products?limit=100');
      set({ products: result.products.map(normalizeProduct), isRemote: true });
    } catch {
      set({ products: allProductsDB, isRemote: false });
    } finally {
      set({ isLoading: false });
    }
  },
}));
