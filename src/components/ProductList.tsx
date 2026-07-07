import React from 'react';
import ProductCard, { Product } from './ProductCard';
import { motion } from 'motion/react';

interface ProductListProps {
  title: string;
  products: Product[];
  link: string;
}

export default function ProductList({ title, products, link }: ProductListProps) {
  return (
    <section className="section overflow-hidden py-[50px]">
      <div className="container mx-auto px-[15px]">
        <div className="text-center mb-8 md:mb-12">
          <motion.h2 
            initial={{ y: 20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            className="inline-block max-w-full bg-[#ff0000] px-8 py-4 text-[22px] font-semibold text-white shadow-[5px_5px_0_0_rgba(255,0,0,0.15)] rounded-[50px_0_50px_0] sm:px-12 md:text-[38px]"
          >
            <a href={link}>{title}</a>
          </motion.h2>
        </div>

        <div className="flex flex-wrap md:-mx-[6px]">
          {products.map((product) => (
            <div key={product.id} className="w-1/2 min-w-0 md:w-1/3 lg:w-1/5">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
