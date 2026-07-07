import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Key, Mail } from 'lucide-react';
import { useToastStore } from '@/src/store/toastStore';
import { useAuthStore } from '@/src/store/authStore';

export default function Login() {
  const navigate = useNavigate();
  const showToast = useToastStore((state) => state.showToast);
  const login = useAuthStore((state) => state.login);
  const isLoading = useAuthStore((state) => state.isLoading);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }
    const result = await login(email, password);
    if (!result.success) {
      setError(result.message);
      return;
    }
    setPassword('');
    showToast('Đăng nhập thành công');
    const loggedInUser = useAuthStore.getState().currentUser;
    navigate(loggedInUser?.role === 'ADMIN' ? '/admin' : '/profile');
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-gray-800">
      <div className="bg-[#f5f5f5] py-3">
        <div className="container mx-auto px-4 md:px-8 flex items-center gap-2 text-[13px] text-gray-500">
          <Link to="/" className="hover:text-[#9c4533]">Trang chủ</Link>
          <ChevronRight size={12} />
          <span className="text-[#9c4533]">Đăng nhập tài khoản</span>
        </div>
      </div>
      <main className="flex-1 flex items-center justify-center py-16 px-4">
        <div className="w-full max-w-[460px] bg-white p-8 md:p-10 border border-gray-100 shadow-sm rounded-sm">
          <h1 className="text-2xl font-bold uppercase tracking-widest text-center mb-8">Đăng nhập</h1>
          {error && <p className="text-red-500 text-xs mb-6 text-center font-bold uppercase">{error}</p>}
          <form onSubmit={handleLogin} className="space-y-6" autoComplete="off">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Email tài khoản</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
                <input type="email" autoComplete="off" name="mf-page-login-email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full h-12 pl-12 pr-4 border border-gray-200 outline-none focus:border-[#9c4533]" placeholder="email@example.com" />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Mật khẩu</label>
              <div className="relative">
                <Key size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
                <input type="password" autoComplete="new-password" name="mf-page-login-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full h-12 pl-12 pr-4 border border-gray-200 outline-none focus:border-[#9c4533]" placeholder="••••••••" />
              </div>
            </div>
            <button disabled={isLoading} type="submit" className="w-full bg-[#9c4533] disabled:opacity-60 text-white py-4 font-bold uppercase tracking-[0.2em] hover:bg-black">
              {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
          <div className="mt-8 pt-6 border-t border-gray-50 text-center">
            <p className="text-sm text-gray-500">Chưa có tài khoản? <Link to="/register" className="text-[#9c4533] font-bold underline">Đăng ký ngay</Link></p>
          </div>
        </div>
      </main>
    </div>
  );
}
