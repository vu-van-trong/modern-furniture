import { create } from 'zustand';
import { ApiError, api, type ApiFieldError } from '@/src/lib/api';

export interface Address {
  id: string;
  receiverName: string;
  receiverPhone: string;
  fullAddress: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatar: string;
  role: 'CUSTOMER' | 'ADMIN';
  addresses: Address[];
  password?: string;
}

type AuthResult = { success: boolean; message: string; errors?: ApiFieldError[] };
type AuthState = {
  currentUser: User | null;
  registeredUsers: User[];
  isLoggedIn: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  register: (user: { fullName: string; email: string; phone: string; password: string; avatar?: string; addresses?: Address[] }) => Promise<AuthResult>;
  updateUser: (updatedUser: Pick<User, 'fullName' | 'phone' | 'avatar'> & Partial<User>) => Promise<AuthResult>;
  saveAddress: (address: Omit<Address, 'id'>, id?: string) => Promise<AuthResult>;
  deleteAddress: (id: string) => Promise<AuthResult>;
};

export const useAuthStore = create<AuthState>((set) => {
  const applyUser = (user: User | null) => {
    set({ currentUser: user, isLoggedIn: Boolean(user) });
    window.dispatchEvent(new Event('userUpdated'));
  };

  return {
    currentUser: null,
    registeredUsers: [],
    isLoggedIn: false,
    isInitialized: false,
    isLoading: false,
    initialize: async () => {
      try {
        const { user } = await api<{ user: User }>('/api/auth/me');
        applyUser(user);
      } catch {
        applyUser(null);
      } finally {
        set({ isInitialized: true });
      }
    },
    login: async (email, password) => {
      set({ isLoading: true });
      try {
        const { user } = await api<{ user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        applyUser(user);
        return { success: true, message: 'Đăng nhập thành công' };
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Đăng nhập thất bại',
          errors: error instanceof ApiError ? error.errors : [],
        };
      } finally {
        set({ isLoading: false, isInitialized: true });
      }
    },
    logout: async () => {
      try {
        await api('/api/auth/logout', { method: 'POST' });
      } finally {
        applyUser(null);
        set({ isInitialized: true });
      }
    },
    register: async ({ fullName, email, phone, password }) => {
      set({ isLoading: true });
      try {
        const { user } = await api<{ user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, phone, password }),
        });
        applyUser(user);
        return { success: true, message: 'Đăng ký thành công' };
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Đăng ký thất bại',
          errors: error instanceof ApiError ? error.errors : [],
        };
      } finally {
        set({ isLoading: false, isInitialized: true });
      }
    },
    updateUser: async (updatedUser) => {
      try {
        const { user } = await api<{ user: User }>('/api/users/me', {
          method: 'PUT',
          body: JSON.stringify({
            fullName: updatedUser.fullName,
            phone: updatedUser.phone,
            avatar: updatedUser.avatar,
            ...(updatedUser.password ? { password: updatedUser.password } : {}),
          }),
        });
        applyUser(user);
        return { success: true, message: 'Cập nhật hồ sơ thành công' };
      } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'Cập nhật thất bại' };
      }
    },
    saveAddress: async (address, id) => {
      try {
        await api(`/api/users/me/addresses${id ? `/${id}` : ''}`, {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(address),
        });
        const { user } = await api<{ user: User }>('/api/auth/me');
        applyUser(user);
        return { success: true, message: id ? 'Đã cập nhật địa chỉ' : 'Đã thêm địa chỉ mới' };
      } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'Không thể lưu địa chỉ' };
      }
    },
    deleteAddress: async (id) => {
      try {
        await api(`/api/users/me/addresses/${id}`, { method: 'DELETE' });
        const { user } = await api<{ user: User }>('/api/auth/me');
        applyUser(user);
        return { success: true, message: 'Đã xóa địa chỉ' };
      } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'Không thể xóa địa chỉ' };
      }
    },
  };
});
