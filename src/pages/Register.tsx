import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useToastStore } from '@/src/store/toastStore';
import { useAuthStore } from '@/src/store/authStore';

export default function Register() {
  const navigate = useNavigate();
  const showToast = useToastStore((state) => state.showToast);
  const register = useAuthStore((state) => state.register);
  const isLoading = useAuthStore((state) => state.isLoading);
  const [formData, setFormData] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!formData.fullName || !formData.email || !formData.password || !formData.phone) {
      setError('Vui lòng điền đầy đủ các trường bắt buộc');
      return;
    }
    if (formData.password.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }
    const result = await register(formData);
    if (!result.success) {
      setError(result.message);
      return;
    }
    showToast(result.message);
    navigate('/profile');
  };

  const field = (name: keyof typeof formData, type: string, placeholder: string, autoComplete: string) => (
    <input
      type={type}
      placeholder={placeholder}
      autoComplete={autoComplete}
      className="w-full h-12 px-4 border border-gray-200 outline-none focus:border-[#9c4533]"
      value={formData[name]}
      onChange={(event) => setFormData({ ...formData, [name]: event.target.value })}
    />
  );

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-gray-800">
      <div className="bg-[#f5f5f5] py-3">
        <div className="container mx-auto px-4 md:px-8 flex items-center gap-2 text-[13px] text-gray-500">
          <Link to="/" className="hover:text-[#9c4533]">Trang chủ</Link>
          <ChevronRight size={12} />
          <span className="text-[#9c4533]">Đăng ký tài khoản</span>
        </div>
      </div>
      <main className="flex-1 flex items-center justify-center py-16 px-4">
        <div className="w-full max-w-[500px] bg-white p-8 md:p-10 border border-gray-100 shadow-sm rounded-sm">
          <h1 className="text-2xl font-bold uppercase tracking-widest text-center mb-8">Đăng ký tài khoản</h1>
          {error && <p className="text-red-500 text-xs mb-6 text-center font-bold uppercase">{error}</p>}
          <form onSubmit={handleSubmit} className="space-y-5">
            {field('fullName', 'text', 'Họ và tên *', 'name')}
            {field('email', 'email', 'Email *', 'email')}
            {field('phone', 'tel', 'Số điện thoại *', 'tel')}
            {field('password', 'password', 'Mật khẩu *', 'new-password')}
            {field('confirmPassword', 'password', 'Xác nhận mật khẩu *', 'new-password')}
            <button disabled={isLoading} type="submit" className="w-full bg-[#9c4533] disabled:opacity-60 text-white py-4 font-bold uppercase tracking-[0.2em] hover:bg-black">
              {isLoading ? 'Đang đăng ký...' : 'Đăng ký'}
            </button>
          </form>
          <div className="mt-8 pt-6 border-t border-gray-50 text-center">
            <p className="text-sm text-gray-500">Đã có tài khoản? <Link to="/login" className="text-[#9c4533] font-bold underline">Đăng nhập ngay</Link></p>
          </div>
        </div>
      </main>
    </div>
  );
}
