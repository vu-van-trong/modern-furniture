import { type ElementType, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  ChevronRight,
  Grid3X3,
  Home,
  LampDesk,
  Layers3,
  Sofa,
  X,
} from 'lucide-react';
import type { ProductFull } from '../data/products';
import { useProductStore } from '../store/productStore';

type SceneId = 'living' | 'bedroom' | 'working';

interface LookbookHotspot {
  productId: string;
  label: string;
  note: string;
  top: string;
  left: string;
}

interface LookbookScene {
  id: SceneId;
  name: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  mood: string;
  palette: string[];
  productsPath: string;
  hotspots: LookbookHotspot[];
}

const scenes: LookbookScene[] = [
  {
    id: 'living',
    name: 'Phòng khách',
    eyebrow: 'Không gian tiếp khách',
    title: 'Phòng khách hiện đại với điểm nhấn ấm áp',
    description:
      'Sofa gọn, ghế thư giãn và đèn trang trí được phối theo tỷ lệ mở, giúp không gian tiếp khách sang hơn mà vẫn dễ sống mỗi ngày.',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&q=85&w=1800',
    mood: 'Cân bằng giữa gỗ tự nhiên, vải mềm và ánh sáng vàng nhẹ.',
    palette: ['#1f2933', '#9c4533', '#d8b892', '#f2f0ea'],
    productsPath: '/collections/all?room=living',
    hotspots: [
      { productId: 'sofa-2-cho-ngoi', label: 'Sofa 2 chỗ', note: 'Khối ngồi chính', top: '63%', left: '48%' },
      { productId: 'ghe-phong-khach-arctander', label: 'Ghế Arctander', note: 'Điểm nhấn độc bản', top: '68%', left: '22%' },
      { productId: 'den-treo-sang-trong-hubert', label: 'Đèn Hubert', note: 'Ánh sáng trung tâm', top: '22%', left: '58%' },
    ],
  },
  {
    id: 'bedroom',
    name: 'Phòng ngủ',
    eyebrow: 'Góc nghỉ yên tĩnh',
    title: 'Góc nghỉ dưỡng tinh gọn, mềm và riêng tư',
    description:
      'Bảng màu trung tính kết hợp ghế bập bênh, đèn bàn và kệ lưu trữ để tạo cảm giác thư giãn như một suite nhỏ tại nhà.',
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&q=85&w=1800',
    mood: 'Mềm mại, ít vật dụng thừa, ưu tiên cảm giác chậm và ánh sáng dịu.',
    palette: ['#263238', '#6f7d57', '#b98f66', '#f4f1ec'],
    productsPath: '/collections/all?room=bedroom',
    hotspots: [
      { productId: 'ghe-go-bap-benh-iconic', label: 'Ghế bập bênh', note: 'Góc đọc sách', top: '66%', left: '24%' },
      { productId: 'den-de-ban-gon-nhe-petite', label: 'Đèn Petite', note: 'Ánh sáng đầu giường', top: '45%', left: '72%' },
      { productId: 'tu-sach-go-tu-nhien', label: 'Tủ sách gỗ', note: 'Lưu trữ mở', top: '54%', left: '86%' },
    ],
  },
  {
    id: 'working',
    name: 'Làm việc',
    eyebrow: 'Không gian tập trung',
    title: 'Góc làm việc gọn, rõ việc và có chiều sâu',
    description:
      'Mặt bàn linh hoạt, đèn bàn ánh sáng tập trung và phụ kiện âm thanh nhỏ giúp góc làm việc sáng sạch nhưng không lạnh.',
    image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&q=85&w=1800',
    mood: 'Đường nét thẳng, màu tối có điểm ấm, mọi vật dụng đều có lý do.',
    palette: ['#111827', '#1a6b9a', '#c47a27', '#f6f7f4'],
    productsPath: '/collections/all?room=working',
    hotspots: [
      { productId: 'ban-xep-gon-nhe-tb01', label: 'Bàn TB01', note: 'Mặt bàn linh hoạt', top: '67%', left: '47%' },
      { productId: 'den-de-ban-gon-nhe-petite', label: 'Đèn Petite', note: 'Ánh sáng tập trung', top: '39%', left: '61%' },
      { productId: 'loa-bluetooth-bo-beoplay', label: 'Loa Beoplay', note: 'Âm thanh nhỏ gọn', top: '56%', left: '75%' },
    ],
  },
];

const sceneIcons: Record<SceneId, ElementType> = {
  living: Sofa,
  bedroom: BedDouble,
  working: LampDesk,
};

const productCopy: Record<string, { title: string; category: string }> = {
  'sofa-2-cho-ngoi': { title: 'Sofa 2 chỗ ngồi', category: 'Nội thất phòng khách' },
  'ghe-phong-khach-arctander': { title: 'Ghế phòng khách Arctander', category: 'Ghế thư giãn' },
  'den-treo-sang-trong-hubert': { title: 'Đèn treo Hubert', category: 'Đèn trang trí' },
  'ghe-go-bap-benh-iconic': { title: 'Ghế gỗ bập bênh Iconic', category: 'Ghế đọc sách' },
  'den-de-ban-gon-nhe-petite': { title: 'Đèn để bàn Petite', category: 'Đèn bàn' },
  'tu-sach-go-tu-nhien': { title: 'Tủ sách gỗ tự nhiên', category: 'Lưu trữ' },
  'ban-xep-gon-nhe-tb01': { title: 'Bàn xếp gọn TB01', category: 'Bàn làm việc' },
  'loa-bluetooth-bo-beoplay': { title: 'Loa Bluetooth Beoplay', category: 'Phụ kiện không gian' },
};

const formatPrice = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}đ`;

const getProductTitle = (product: ProductFull) => productCopy[product.id]?.title ?? product.title;

const getProductCategory = (product: ProductFull) => productCopy[product.id]?.category ?? product.category;

export default function Lookbook() {
  const products = useProductStore((state) => state.products);
  const navigate = useNavigate();
  const sceneSectionRef = useRef<HTMLElement | null>(null);
  const [activeSceneId, setActiveSceneId] = useState<SceneId>('living');
  const [activeProductId, setActiveProductId] = useState<string | null>(scenes[0].hotspots[0].productId);

  const activeScene = useMemo(
    () => scenes.find((scene) => scene.id === activeSceneId) ?? scenes[0],
    [activeSceneId],
  );

  const activeProduct = useMemo(
    () => products.find((product) => product.id === activeProductId) ?? null,
    [activeProductId, products],
  );

  const featuredProducts = activeScene.hotspots
    .map((hotspot) => products.find((product) => product.id === hotspot.productId))
    .filter((product): product is ProductFull => Boolean(product));

  const activeHotspot = activeScene.hotspots.find((hotspot) => hotspot.productId === activeProductId);

  const selectScene = (sceneId: SceneId, scrollToScene = false) => {
    const nextScene = scenes.find((scene) => scene.id === sceneId) ?? scenes[0];
    setActiveSceneId(sceneId);
    setActiveProductId(nextScene.hotspots[0]?.productId ?? null);

    if (scrollToScene) {
      window.requestAnimationFrame(() => {
        sceneSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7f4] font-sans text-[#1f2933]">
      <section className="relative min-h-[78vh] overflow-hidden bg-[#111827]">
        <img
          src={activeScene.image}
          alt={activeScene.title}
          className="absolute inset-0 h-full w-full object-cover opacity-[0.68]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/78 via-black/42 to-black/12" />

        <div className="relative z-10 mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-end px-4 pb-8 pt-24 sm:px-6 lg:px-8">
          <div className="max-w-3xl pb-8 text-white">
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/72 sm:text-xs">
              Lookbook nội thất
            </p>
            <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-normal sm:text-5xl lg:text-6xl">
              Không gian sống có gu, từng món đồ có điểm chạm.
            </h1>
            <p className="mt-6 max-w-2xl text-base font-medium leading-8 text-white/78 sm:text-lg">
              Chọn một bối cảnh, xem cách từng món nội thất được đặt vào đời sống thực tế và đi thẳng đến sản phẩm phù hợp.
            </p>
          </div>

          <div className="grid gap-3 border-t border-white/18 pt-5 sm:grid-cols-3">
            {scenes.map((scene) => {
              const Icon = sceneIcons[scene.id];
              const isActive = scene.id === activeScene.id;

              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => selectScene(scene.id)}
                  aria-pressed={isActive}
                  className={`group flex items-center justify-between gap-4 border px-4 py-4 text-left transition-all ${
                    isActive
                      ? 'border-white bg-white text-[#111827]'
                      : 'border-white/20 bg-white/[0.08] text-white hover:border-white/55 hover:bg-white/[0.14]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 items-center justify-center border ${
                        isActive ? 'border-[#111827]/15 bg-[#f6f7f4]' : 'border-white/18 bg-black/20'
                      }`}
                    >
                      <Icon size={18} />
                    </span>
                    <span>
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] opacity-70">
                        {scene.eyebrow}
                      </span>
                      <span className="mt-1 block text-sm font-extrabold">{scene.name}</span>
                    </span>
                  </span>
                  <ChevronRight size={17} className="shrink-0 transition-transform group-hover:translate-x-1" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section
        ref={sceneSectionRef}
        className="mx-auto grid max-w-7xl scroll-mt-24 gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.45fr_0.75fr] lg:px-8 lg:py-20"
      >
        <div className="min-w-0">
          <div className="mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9c4533]">{activeScene.eyebrow}</p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-normal sm:text-4xl">
                {activeScene.title}
              </h2>
              <p className="mt-4 text-sm leading-7 text-gray-600 sm:text-base">{activeScene.description}</p>
            </div>

            <Link
              to={activeScene.productsPath}
              className="inline-flex h-12 items-center justify-center gap-2 bg-[#1f2933] px-6 text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#9c4533]"
            >
              Xem bộ sưu tập
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="relative overflow-hidden bg-[#111827] shadow-2xl shadow-black/10">
            <img
              src={activeScene.image}
              alt={activeScene.title}
              className="aspect-[16/11] w-full object-cover md:aspect-[16/9]"
            />
            <div className="absolute inset-0 bg-black/10" />

            {activeScene.hotspots.map((hotspot, index) => {
              const isActive = hotspot.productId === activeProductId;

              return (
                <button
                  key={hotspot.productId}
                  type="button"
                  onClick={() => setActiveProductId(hotspot.productId)}
                  aria-pressed={isActive}
                  className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 text-left outline-none"
                  style={{ top: hotspot.top, left: hotspot.left }}
                  aria-label={hotspot.label}
                >
                  <span
                    className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold shadow-xl transition-all group-focus-visible:ring-4 group-focus-visible:ring-white/70 ${
                      isActive ? 'scale-110 bg-[#9c4533] text-white' : 'bg-white text-[#1f2933] group-hover:scale-110'
                    }`}
                  >
                    {isActive && <span className="absolute inset-0 rounded-full bg-[#9c4533] opacity-45 animate-ping" />}
                    <span className="relative">{index + 1}</span>
                  </span>
                  <span
                    className={`pointer-events-none mt-2 hidden min-w-36 border border-white/20 bg-white/94 px-3 py-2 shadow-xl backdrop-blur transition-all sm:block ${
                      isActive
                        ? 'translate-y-0 opacity-100'
                        : 'translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100'
                    }`}
                  >
                    <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#9c4533]">
                      {hotspot.note}
                    </span>
                    <span className="mt-1 block text-xs font-semibold text-[#1f2933]">{hotspot.label}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {activeScene.hotspots.map((hotspot, index) => {
              const isActive = hotspot.productId === activeProductId;

              return (
                <button
                  key={hotspot.productId}
                  type="button"
                  onClick={() => setActiveProductId(hotspot.productId)}
                  aria-pressed={isActive}
                  className={`flex items-center gap-3 border bg-white p-3 text-left transition-all ${
                    isActive ? 'border-[#9c4533] shadow-lg shadow-[#9c4533]/10' : 'border-gray-200 hover:border-gray-400'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      isActive ? 'bg-[#9c4533] text-white' : 'bg-[#f6f7f4] text-[#1f2933]'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold uppercase tracking-[0.12em] text-[#9c4533]">
                      {hotspot.note}
                    </span>
                    <span className="mt-1 block truncate text-sm font-semibold">{hotspot.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start lg:pt-[112px]">
          <div className="border border-gray-200 bg-white p-5 shadow-xl shadow-black/5">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9c4533]">Món đang chọn</p>
                <h3 className="mt-2 text-xl font-extrabold leading-tight">Sản phẩm trong phối cảnh</h3>
              </div>
              {activeProduct && (
                <button
                  type="button"
                  onClick={() => setActiveProductId(null)}
                  className="flex h-9 w-9 items-center justify-center border border-gray-200 text-gray-500 transition-colors hover:border-[#9c4533] hover:text-[#9c4533]"
                  aria-label="Đóng sản phẩm"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {activeProduct ? (
              <div className="pt-5">
                <div className="overflow-hidden bg-[#f6f7f4]">
                  <img src={activeProduct.image} alt={getProductTitle(activeProduct)} className="aspect-[4/3] w-full object-cover" />
                </div>
                <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-gray-400">
                  {activeHotspot?.note ?? getProductCategory(activeProduct)}
                </p>
                <h4 className="mt-2 text-2xl font-extrabold leading-tight">{getProductTitle(activeProduct)}</h4>
                <p className="mt-3 text-sm leading-6 text-gray-600">{getProductCategory(activeProduct)}</p>
                <p className="mt-3 text-lg font-extrabold text-[#9c4533]">{formatPrice(activeProduct.price)}</p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {activeProduct.variants.map((variant, index) => (
                    <span
                      key={variant.value}
                      className="inline-flex items-center gap-2 border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600"
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/10"
                        style={{ backgroundColor: variant.color }}
                      />
                      Màu {index + 1}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/product/${activeProduct.id}`)}
                  className="mt-6 flex h-12 w-full items-center justify-center gap-2 bg-[#9c4533] px-5 text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#1f2933]"
                >
                  Xem chi tiết
                  <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <div className="pt-5">
                <div className="bg-[#f6f7f4] p-5">
                  <p className="text-sm leading-6 text-gray-600">
                    Chọn một điểm trên ảnh hoặc chọn sản phẩm bên dưới để xem chi tiết phối cảnh, màu sắc và giá.
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  {activeScene.hotspots.map((hotspot, index) => (
                    <button
                      key={hotspot.productId}
                      type="button"
                      onClick={() => setActiveProductId(hotspot.productId)}
                      className="flex w-full items-center justify-between border border-gray-200 px-3 py-3 text-left transition-colors hover:border-[#9c4533] hover:text-[#9c4533]"
                    >
                      <span className="text-sm font-semibold">{hotspot.label}</span>
                      <span className="text-xs font-extrabold">{String(index + 1).padStart(2, '0')}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {featuredProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => setActiveProductId(product.id)}
                aria-pressed={product.id === activeProductId}
                className={`border bg-white p-2 text-left transition-all ${
                  product.id === activeProductId ? 'border-[#9c4533] shadow-lg shadow-[#9c4533]/10' : 'border-gray-200 hover:border-gray-400'
                }`}
              >
                <img src={product.image} alt={getProductTitle(product)} className="aspect-square w-full object-cover" />
                <span className="mt-2 block truncate text-xs font-bold">{getProductTitle(product)}</span>
              </button>
            ))}
          </div>
        </aside>
      </section>

      <section className="border-y border-gray-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          {[
            { icon: Home, title: 'Phối cảnh thật', text: 'Bố cục được xây theo tỷ lệ phòng ở thực tế, dễ ứng dụng vào căn hộ và nhà phố.' },
            { icon: Layers3, title: 'Tầng chất liệu', text: 'Mỗi cảnh có bảng màu, chất liệu và điểm nhấn ánh sáng riêng để tránh cảm giác đơn điệu.' },
            { icon: Grid3X3, title: 'Mua theo phòng', text: 'Đi thẳng đến danh mục phòng khách, phòng ngủ hoặc góc làm việc sau khi chọn phong cách.' },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div key={item.title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#1f2933] text-white">
                  <Icon size={18} />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold tracking-normal">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-gray-600">{item.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9c4533]">Bảng cảm hứng</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-normal sm:text-4xl">Chọn phong cách bắt đầu</h2>
          </div>
          <Link
            to="/collections/all"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#1f2933] underline decoration-[#9c4533] underline-offset-8 transition-colors hover:text-[#9c4533]"
          >
            Tất cả sản phẩm
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {scenes.map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => selectScene(scene.id, true)}
              aria-pressed={scene.id === activeScene.id}
              className={`group overflow-hidden border bg-white text-left transition-all hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/10 ${
                scene.id === activeScene.id ? 'border-[#9c4533]' : 'border-gray-200'
              }`}
            >
              <div className="relative overflow-hidden">
                <img src={scene.image} alt={scene.title} className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute left-4 top-4 bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1f2933]">
                  {scene.name}
                </span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-extrabold leading-tight">{scene.title}</h3>
                <p className="mt-3 text-sm leading-6 text-gray-600">{scene.mood}</p>
                <div className="mt-5 flex items-center justify-between">
                  <div className="flex gap-2">
                    {scene.palette.map((color) => (
                      <span
                        key={color}
                        className="h-5 w-5 rounded-full border border-black/10"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <ChevronRight size={18} className="transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
