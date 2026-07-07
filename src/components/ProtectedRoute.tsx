import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/src/store/authStore';

export default function ProtectedRoute() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  if (!isInitialized) {
    return <div className="min-h-[50vh] flex items-center justify-center text-sm text-gray-500">Đang kiểm tra phiên đăng nhập...</div>;
  }
  return isLoggedIn ? <Outlet /> : <Navigate to="/login" replace />;
}
