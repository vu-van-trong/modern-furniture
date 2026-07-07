import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header'; // Đảm bảo đường dẫn này đúng với cấu trúc của bạn
import Footer from './components/Footer';
import Home from './pages/Home';
import Blog from './pages/Blog';
import BlogPostDetail from './pages/BlogPostDetail';
import Collection from './pages/Collection';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import LandingPage from './pages/LandingPage';
import Lookbook from './pages/Lookbook'; // ⭐ THÊM MỚI: Import trang Lookbook
import SalePage from './pages/SalePage'; // ⭐ THÊM MỚI: Import trang Săn Deal
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import ThankYou from './pages/ThankYou';
import Orders from './pages/Orders';
import ProtectedRoute from './components/ProtectedRoute';
import Toast from './components/Toast';
import ScrollToTop from './components/ScrollToTop';
import { useAuthStore } from './store/authStore';
import { useProductStore } from './store/productStore';
import AdminRoute from './components/AdminRoute';
import Admin from './pages/Admin';

export default function App() {
  const initializeAuth = useAuthStore((state) => state.initialize);
  const loadProducts = useProductStore((state) => state.loadProducts);

  useEffect(() => {
    void initializeAuth();
    void loadProducts();
  }, [initializeAuth, loadProducts]);

  return (
    <Router>
      <ScrollToTop />
      <div className="flex flex-col min-h-screen">
        {/* 🏗️ Header dùng chung cho toàn bộ hệ thống */}
        <Header />

        {/* 📱 Nội dung thay đổi theo đường dẫn */}
        <main className="flex-grow">
          <Routes>
            {/* 🏠 Trang chủ */}
            <Route path="/" element={<Home />} />
            
            {/* 🚀 Trang Landing Page (Tích hợp mới) */}
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/pages/ldp-furniture-1" element={<LandingPage />} />
            
            {/* 🔥 Trang Săn Deal (Vừa được thêm mới) */}
            <Route path="/san-deal" element={<SalePage />} />
            
            {/* 📸 Trang Lookbook - Không gian cảm hứng (Thêm mới) */}
            <Route path="/lookbook" element={<Lookbook />} />
            
            {/* 📦 Hệ thống Sản phẩm & Danh mục */}
            <Route path="/collections/all" element={<Collection />} />
            <Route path="/collections" element={<Collection />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            
            {/* 🛒 Giỏ hàng */}
            <Route path="/cart" element={<Cart />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/thank-you" element={<ThankYou />} />
              <Route path="/orders" element={<Orders />} />
            </Route>
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<Admin />} />
            </Route>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* 📰 Hệ thống Tin tức (Blog) */}
            <Route path="/blogs/news" element={<Blog />} />
            <Route path="/blogs/news/:id" element={<BlogPostDetail />} />
            <Route path="/blog/:id" element={<BlogPostDetail />} />
            
            {/* 🛡️ Chuyển hướng nếu người dùng nhập sai đường dẫn */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* 🏢 Footer dùng chung cho toàn bộ hệ thống */}
        <Footer />
        <Toast />
      </div>
    </Router>
  );
}
