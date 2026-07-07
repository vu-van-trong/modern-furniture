import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ChevronRight, User, Mail, Phone, MapPin, Lock, Save, LogOut, 
  Eye, EyeOff, ShieldCheck, Plus, Trash2, Edit2, CheckCircle, 
  X, MapPinned, Camera, Upload, LayoutDashboard
} from 'lucide-react';
import { useToastStore } from '@/src/store/toastStore';
import { cn } from '@/src/lib/utils';
import { useAuthStore } from '@/src/store/authStore';

interface Address {
  id: string;
  receiverName: string;
  receiverPhone: string;
  fullAddress: string;
  isDefault: boolean;
}

export default function Profile() {
  const navigate = useNavigate();
  const showToast = useToastStore((state) => state.showToast);
  const currentUser = useAuthStore((state) => state.currentUser);
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const updateUser = useAuthStore((state) => state.updateUser);
  const saveAddress = useAuthStore((state) => state.saveAddress);
  const deleteAddress = useAuthStore((state) => state.deleteAddress);
  const logout = useAuthStore((state) => state.logout);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [activeTab, setActiveTab] = useState<'info' | null>('info');
  const [showPassword, setShowPassword] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    avatar: '', // ⭐ THÊM MỚI: Ảnh đại diện Base64
    addresses: [] as Address[]
  });

  // Address Modal State
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState({
    receiverName: '',
    receiverPhone: '',
    fullAddress: '',
    isDefault: false
  });

  useEffect(() => {
    if (!isLoggedIn || !currentUser) {
      navigate('/login');
      return;
    }

    setFormData({
      fullName: currentUser.fullName || '',
      email: currentUser.email || '',
      phone: currentUser.phone || '',
      password: currentUser.password || '',
      avatar: currentUser.avatar || '',
      addresses: currentUser.addresses || []
    });
  }, [currentUser, isLoggedIn, navigate]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const updatedUser = { ...formData };
    await updateUser(updatedUser);
    showToast('Cập nhật hồ sơ thành công!');
  };

  const handleLogout = async () => {
    await logout();
    showToast('Đã đăng xuất tài khoản');
    navigate('/');
  };

  // --- Avatar Logic ---
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast('Ảnh quá lớn (vui lòng chọn ảnh < 2MB)');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const updatedUser = { ...formData, avatar: base64String };
        setFormData(updatedUser);
        void updateUser(updatedUser);
        showToast('Đã cập nhật ảnh đại diện');
      };
      reader.readAsDataURL(file);
    }
  };

  // --- Address Logic ---
  const openAddressModal = (address?: Address) => {
    if (address) {
      setEditingAddressId(address.id);
      setAddressForm({
        receiverName: address.receiverName,
        receiverPhone: address.receiverPhone,
        fullAddress: address.fullAddress,
        isDefault: address.isDefault
      });
    } else {
      setEditingAddressId(null);
      setAddressForm({
        receiverName: formData.fullName,
        receiverPhone: formData.phone,
        fullAddress: '',
        isDefault: formData.addresses.length === 0
      });
    }
    setIsAddressModalOpen(true);
  };

  const handleSaveAddress = async () => {
    if (!addressForm.receiverName || !addressForm.receiverPhone || !addressForm.fullAddress) {
      showToast('Vui lòng điền đầy đủ thông tin địa chỉ');
      return;
    }

    const saveResult = await saveAddress(addressForm, editingAddressId ?? undefined);
    if (saveResult.success) setIsAddressModalOpen(false);
    showToast(saveResult.message);
    return;

    let updatedAddresses = [...formData.addresses];
    
    if (addressForm.isDefault) {
      updatedAddresses = updatedAddresses.map(a => ({ ...a, isDefault: false }));
    }

    if (editingAddressId) {
      updatedAddresses = updatedAddresses.map(a => 
        a.id === editingAddressId ? { ...addressForm, id: a.id } : a
      );
    } else {
      updatedAddresses.push({
        ...addressForm,
        id: Date.now().toString()
      });
    }

    const updatedUser = { ...formData, addresses: updatedAddresses };
    setFormData(updatedUser);
    updateUser(updatedUser);
    setIsAddressModalOpen(false);
    showToast(editingAddressId ? 'Đã cập nhật địa chỉ' : 'Đã thêm địa chỉ mới');
  };

  const handleDeleteAddress = async (id: string) => {
    const deleteResult = await deleteAddress(id);
    showToast(deleteResult.message);
    return;
    const updatedAddresses = formData.addresses.filter(a => a.id !== id);
    const updatedUser = { ...formData, addresses: updatedAddresses };
    setFormData(updatedUser);
    updateUser(updatedUser);
    showToast('Đã xóa địa chỉ');
  };

  const setAsDefault = async (id: string) => {
    const selectedAddress = formData.addresses.find((item) => item.id === id);
    if (!selectedAddress) return;
    const defaultResult = await saveAddress({ ...selectedAddress, isDefault: true }, id);
    showToast(defaultResult.message);
    return;
    const updatedAddresses = formData.addresses.map(a => ({
      ...a,
      isDefault: a.id === id
    }));
    const updatedUser = { ...formData, addresses: updatedAddresses };
    setFormData(updatedUser);
    updateUser(updatedUser);
    showToast('Đã đặt làm mặc định');
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] flex flex-col font-sans text-gray-800">
      <div className="bg-[#f5f5f5] py-3">
        <div className="container mx-auto px-4 md:px-8 flex items-center gap-2 text-[13px] text-gray-500">
          <Link to="/" className="hover:text-[#9c4533]">Trang chủ</Link>
          <ChevronRight size={12} />
          <span className="text-[#9c4533]">Hồ sơ cá nhân</span>
        </div>
      </div>

      <main className="flex-1 container mx-auto px-4 md:px-8 py-16">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-12 items-start">
          
          <aside className="w-full md:w-72 shrink-0">
            <div className="bg-white border border-gray-100 p-8 rounded-sm shadow-sm sticky top-32">
              <div className="flex flex-col items-center text-center mb-8">
                {/* ⭐ CẬP NHẬT: Avatar hiển thị và chỉnh sửa nhanh */}
                <div 
                  className="w-24 h-24 rounded-full border-4 border-[#9c4533]/10 flex items-center justify-center mb-4 relative group cursor-pointer overflow-hidden"
                  onClick={handleAvatarClick}
                >
                  {formData.avatar ? (
                    <img src={formData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="bg-[#9c4533]/5 w-full h-full flex items-center justify-center">
                      <User size={48} className="text-[#9c4533]" />
                    </div>
                  )}
                  {/* Overlay khi hover */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold">
                    <Camera size={20} className="mb-1" />
                    THAY ĐỔI
                  </div>
                  <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                </div>

                <div className="flex items-center gap-2 mb-1">
                   <h2 className="font-black text-lg uppercase tracking-tight text-gray-900">{formData.fullName || 'Thành viên'}</h2>
                   <ShieldCheck size={16} className="text-blue-500" />
                </div>
                <p className="text-xs text-gray-400 font-medium">{formData.email}</p>
              </div>
              
              <nav className="space-y-1">
                <button 
                  onClick={() => setActiveTab('info')}
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 text-[12px] font-black uppercase tracking-widest rounded-sm transition-all",
                    activeTab === 'info' ? "bg-[#9c4533] text-white shadow-lg shadow-[#9c4533]/20" : "bg-transparent text-gray-500 hover:bg-gray-50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <User size={16} /> Thông tin cá nhân
                  </div>
                  <ChevronRight size={14} className={cn("transition-transform", activeTab === 'info' ? "rotate-90" : "")} />
                </button>

                {currentUser?.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    className="w-full flex items-center justify-between px-4 py-3 text-[12px] font-black uppercase tracking-widest rounded-sm transition-all bg-black text-white hover:bg-[#9c4533] shadow-lg shadow-black/10"
                  >
                    <div className="flex items-center gap-3">
                      <LayoutDashboard size={16} /> Vào trang quản trị
                    </div>
                    <ChevronRight size={14} />
                  </Link>
                )}
                
                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-red-500 hover:bg-red-50 text-[12px] font-black uppercase tracking-widest rounded-sm mt-4 transition-colors">
                  <LogOut size={16} /> Đăng xuất
                </button>
              </nav>
            </div>
          </aside>

          <div className="flex-1 w-full min-h-[400px]">
            {activeTab === 'info' ? (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                {/* 1. Basic Info Form */}
                <div className="bg-white border border-gray-100 p-8 md:p-10 rounded-sm shadow-sm">
                  <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-50">
                    <h1 className="text-2xl font-bold uppercase tracking-tighter flex items-center gap-3 text-[#9c4533]">
                      <User size={24} /> Hồ sơ của tôi
                    </h1>
                    <span className="text-[10px] font-bold text-gray-400 bg-gray-50 px-3 py-1 rounded-full uppercase tracking-widest">ID: {formData.email.split('@')[0]}</span>
                  </div>
                  
                  <form onSubmit={handleSaveProfile} className="space-y-8">
                    {/* Chỉnh sửa ảnh đại diện trong form */}
                    <div className="flex items-center gap-6 p-4 bg-gray-50/50 border border-dashed border-gray-200 rounded-sm">
                       <div className="w-16 h-16 rounded-full overflow-hidden border border-white shadow-sm bg-white shrink-0">
                          {formData.avatar ? (
                            <img src={formData.avatar} alt="Current" className="w-full h-full object-cover" />
                          ) : (
                            <User size={32} className="w-full h-full p-3 text-gray-300" />
                          )}
                       </div>
                       <div className="flex-1">
                          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-900 mb-1">Ảnh đại diện</p>
                          <p className="text-[11px] text-gray-400 mb-3">Tải lên ảnh mới (JPG, PNG, tối đa 2MB)</p>
                          <button 
                            type="button" 
                            onClick={handleAvatarClick}
                            className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest bg-white border border-gray-200 px-4 py-2 hover:border-[#9c4533] hover:text-[#9c4533] transition-all"
                          >
                             <Upload size={14} /> Tải ảnh lên
                          </button>
                       </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Họ và tên</label>
                        <div className="relative"><User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
                          <input type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} className="w-full h-12 pl-12 pr-4 bg-gray-50 border border-gray-100 focus:outline-none focus:bg-white focus:border-[#9c4533] transition-all" />
                        </div>
                      </div>
                                      <div className="space-y-2">
                        <label className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Email</label>
                        <div className="relative"><Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
                          <input type="email" value={formData.email} readOnly className="w-full h-12 pl-12 pr-4 bg-gray-100 border border-gray-100 text-gray-500 cursor-not-allowed" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Số điện thoại</label>
                        <div className="relative"><Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
                          <input type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full h-12 pl-12 pr-4 bg-gray-50 border border-gray-100 focus:outline-none focus:bg-white focus:border-[#9c4533] transition-all" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Mật khẩu</label>
                        <div className="relative"><Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
                          <input type={showPassword ? "text" : "password"} value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full h-12 pl-12 pr-12 bg-gray-50 border border-gray-100 focus:outline-none focus:bg-white focus:border-[#9c4533] transition-all" />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                        </div>
                      </div>
                    </div>
                    <button type="submit" className="w-full md:w-auto px-12 py-5 bg-black text-white font-bold uppercase tracking-[0.2em] hover:bg-[#9c4533] transition-all flex items-center justify-center gap-3 shadow-xl shadow-black/10"><Save size={18} /> Lưu thay đổi</button>
                  </form>
                </div>

                {/* 2. Address Book Section */}
                <div className="bg-white border border-gray-100 p-8 md:p-10 rounded-sm shadow-sm">
                  <div className="flex justify-between items-center mb-8 pb-4 border-b border-gray-50">
                    <h2 className="text-xl font-bold uppercase tracking-tighter flex items-center gap-3">
                      <MapPinned size={24} className="text-[#9c4533]" /> Sổ địa chỉ nhận hàng
                    </h2>
                    <button 
                      onClick={() => openAddressModal()}
                      className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#9c4533] hover:text-black transition-colors"
                    >
                      <Plus size={16} /> Thêm địa chỉ
                    </button>
                  </div>

                  <div className="space-y-4">
                    {formData.addresses.length === 0 ? (
                      <div className="text-center py-10 text-gray-400 italic bg-gray-50/50 rounded-sm border border-dashed border-gray-200">Bạn chưa thêm địa chỉ giao hàng nào.</div>
                    ) : (
                      formData.addresses.sort((a,b) => (a.isDefault ? -1 : 1)).map((addr) => (
                        <div key={addr.id} className={cn(
                          "p-6 border transition-all relative group",
                          addr.isDefault ? "border-[#9c4533] bg-[#9c4533]/5 shadow-md" : "border-gray-100 hover:border-gray-300"
                        )}>
                          <div className="flex justify-between items-start mb-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-3">
                                <span className="font-bold text-gray-900 uppercase tracking-tight">{addr.receiverName}</span>
                                {addr.isDefault && (
                                  <span className="flex items-center gap-1 bg-[#9c4533] text-white text-[9px] px-2 py-0.5 font-bold uppercase rounded-full">
                                    <CheckCircle size={10} /> Mặc định
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-500 font-medium">SĐT: {addr.receiverPhone}</p>
                            </div>
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => openAddressModal(addr)} className="p-2 bg-white shadow-sm border border-gray-100 rounded-full text-gray-400 hover:text-blue-500 hover:border-blue-500 transition-all"><Edit2 size={16} /></button>
                              {!addr.isDefault && (
                                <button onClick={() => handleDeleteAddress(addr.id)} className="p-2 bg-white shadow-sm border border-gray-100 rounded-full text-gray-400 hover:text-red-500 hover:border-red-500 transition-all"><Trash2 size={16} /></button>
                              )}
                            </div>
                          </div>
                          <p className="text-sm text-gray-600 leading-relaxed max-w-lg mb-4">{addr.fullAddress}</p>
                          {!addr.isDefault && (
                            <button 
                              onClick={() => setAsDefault(addr.id)}
                              className="text-[11px] font-bold uppercase tracking-widest text-[#9c4533] opacity-60 hover:opacity-100 transition-opacity"
                            >
                              Đặt làm mặc định
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 border border-dashed border-gray-200 rounded-sm bg-gray-50/50 min-h-[500px]">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-xl shadow-[#9c4533]/5 mb-6 relative">
                   {formData.avatar ? (
                     <img src={formData.avatar} alt="Welcome" className="w-full h-full object-cover rounded-full" />
                   ) : (
                     <User size={48} className="text-gray-100" />
                   )}
                   <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-white rounded-full flex items-center justify-center border border-gray-100">
                      <Camera size={16} className="text-[#9c4533]" />
                   </div>
                </div>
                <h3 className="text-2xl font-black uppercase tracking-widest mb-2 text-gray-900">Chào mừng bạn trở lại!</h3>
                <p className="text-gray-400 text-sm max-w-xs leading-relaxed font-medium">Hãy chọn mục bên trái để xem và cập nhật thông tin cá nhân của bạn.</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* 🏙️ Address Modal */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-300 rounded-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold uppercase tracking-widest text-sm">{editingAddressId ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ mới'}</h3>
              <button onClick={() => setIsAddressModalOpen(false)}><X size={20} className="text-gray-400 hover:text-black transition-colors" /></button>
            </div>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-gray-400">Tên người nhận</label>
                  <input value={addressForm.receiverName} onChange={e => setAddressForm({...addressForm, receiverName: e.target.value})} className="w-full h-12 px-4 bg-gray-50 border border-gray-100 outline-none focus:border-[#9c4533] transition-all" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-gray-400">Số điện thoại</label>
                  <input value={addressForm.receiverPhone} onChange={e => setAddressForm({...addressForm, receiverPhone: e.target.value})} className="w-full h-12 px-4 bg-gray-50 border border-gray-100 outline-none focus:border-[#9c4533] transition-all" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase text-gray-400">Địa chỉ chi tiết</label>
                <textarea rows={3} value={addressForm.fullAddress} onChange={e => setAddressForm({...addressForm, fullAddress: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 outline-none focus:border-[#9c4533] transition-all resize-none" />
              </div>
              <label className="flex items-center gap-3 cursor-pointer group">
                <input type="checkbox" checked={addressForm.isDefault} onChange={e => setAddressForm({...addressForm, isDefault: e.target.checked})} className="w-4 h-4 accent-[#9c4533]" />
                <span className="text-sm font-medium text-gray-600 group-hover:text-black transition-colors">Đặt làm địa chỉ mặc định</span>
              </label>
              <button onClick={handleSaveAddress} className="w-full py-5 bg-black text-white font-bold uppercase tracking-[0.2em] hover:bg-[#9c4533] transition-all shadow-xl">
                {editingAddressId ? 'Cập nhật địa chỉ' : 'Thêm mới địa chỉ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
