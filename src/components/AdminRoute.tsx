import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/src/store/authStore';

export default function AdminRoute() {
  const user = useAuthStore((state) => state.currentUser);
  const isInitialized = useAuthStore((state) => state.isInitialized);

  if (!isInitialized) {
    return <div className="min-h-[50vh] flex items-center justify-center text-gray-500">Đang kiểm tra quyền quản trị...</div>;
  }
  return user?.role === 'ADMIN' ? <Outlet /> : <Navigate to="/" replace />;
}
