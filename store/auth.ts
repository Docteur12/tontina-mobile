import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type UserRole =
  | "CLIENT"
  | "VENDOR"
  | "ADMIN"
  | "LIVREUR"
  | "GESTIONNAIRE_STOCK"
  | "CAISSIER"
  | "TECHNICIEN"
  | "SECRETAIRE";

export interface AuthUser {
  id:    string;
  name:  string;
  email: string;
  role:  UserRole;
  image: string | null;
}

interface AuthStore {
  user:    AuthUser | null;
  token:   string | null;
  loading: boolean;
  // actions
  setSession:  (user: AuthUser, token: string) => Promise<void>;
  clearSession: () => Promise<void>;
  loadSession:  () => Promise<void>;
}

const STORAGE_KEY = "cotisshop_session";

export const useAuthStore = create<AuthStore>((set) => ({
  user:    null,
  token:   null,
  loading: true,

  setSession: async (user, token) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ user, token }));
    set({ user, token });
  },

  clearSession: async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    set({ user: null, token: null });
  },

  loadSession: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const { user, token } = JSON.parse(raw);
        set({ user, token });
      }
    } catch {
      // session corrompue, on ignore
    } finally {
      set({ loading: false });
    }
  },
}));
