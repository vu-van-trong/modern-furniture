import React from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

const slides = [
  {
    id: 1,
    mobile: '/images/slideshow_1_largec3a5.jpg',
    desktop: '/images/slideshow_1c3a5.jpg',
    title: 'Sản phẩm nổi bật'
  },
  {
    id: 2,
    mobile: '/images/slideshow_2_largec3a5.png',
    desktop: '/images/slideshow_2c3a5.jpg',
    title: 'Sản phẩm nổi bật'
  },
  {
    id: 3,
    mobile: '/images/slideshow_3_largec3a5.png',
    desktop: '/images/slideshow_3c3a5.jpg',
    title: 'Sản phẩm nổi bật'
  }
];

export default function HeroSlider() {
  return (
    <div id="home-slider" className="relative group w-full max-w-full overflow-hidden">
      <Swiper
        modules={[Navigation, Pagination, Autoplay]}
        spaceBetween={0}
        slidesPerView={1}
        loop={true}
        autoplay={{ delay: 5000 }}
        pagination={{ clickable: true }}
        className="hero-swiper h-auto w-full max-w-full overflow-hidden"
      >
        {slides.map(slide => (
          <SwiperSlide key={slide.id} className="w-full overflow-hidden">
            <a href="/collections/all" className="block w-full overflow-hidden">
              <picture>
                <source media="(max-width: 480px)" srcSet={slide.mobile} />
                <source media="(min-width: 481px)" srcSet={slide.desktop} />
                <img 
                  src={slide.desktop} 
                  alt={slide.title} 
                  className="block h-auto w-full max-w-full object-cover"
                />
              </picture>
            </a>
          </SwiperSlide>
        ))}
      </Swiper>
      
      {/* Custom navigation style to match legacy if needed, or use default swiper */}
      <style>{`
        .hero-swiper .swiper-pagination-bullet {
          width: 10px;
          height: 10px;
          background: transparent;
          border: 2px solid #fff;
          opacity: 1;
        }
        .hero-swiper .swiper-pagination-bullet-active {
          background: #fff;
        }
        .hero-swiper .swiper-pagination {
          bottom: 28px !important;
        }
      `}</style>
    </div>
  );
}
