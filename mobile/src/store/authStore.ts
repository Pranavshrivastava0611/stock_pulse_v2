import { create } from 'zustand';
import { setItem, getItem, deleteItem } from '../utils/storage';

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  setAuth: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  loadToken: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isLoading: true,

  setAuth: async (token: string, user: User) => {
    await setItem('auth_token', token);
    await setItem('user_info', JSON.stringify(user));
    set({ token, user, isLoading: false });
  },

  logout: async () => {
    await deleteItem('auth_token');
    await deleteItem('user_info');
    set({ token: null, user: null, isLoading: false });
  },

  loadToken: async () => {
    try {
      const token = await getItem('auth_token');
      const userInfoStr = await getItem('user_info');
      if (token && userInfoStr) {
        const user = JSON.parse(userInfoStr);
        set({ token, user, isLoading: false });
      } else {
        set({ token: null, user: null, isLoading: false });
      }
    } catch {
      set({ token: null, user: null, isLoading: false });
    }
  },
}));
