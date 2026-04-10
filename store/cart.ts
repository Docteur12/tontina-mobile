import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { calculateMonthly } from "@/lib/utils";

export interface CartItem {
  productId:         string;
  name:              string;
  price:             number;
  quantity:          number;
  image:             string;
  cotisationEnabled: boolean;
  maxMonths:         number;
  interestRate:      number;
}

interface CartStore {
  items:      CartItem[];
  addItem:    (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQty:  (productId: string, qty: number) => void;
  clear:      () => void;
  total:      () => number;
  count:      () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => set((s) => {
        const exists = s.items.find((i) => i.productId === item.productId);
        if (exists) {
          return {
            items: s.items.map((i) =>
              i.productId === item.productId
                ? { ...i, quantity: i.quantity + item.quantity }
                : i
            ),
          };
        }
        return { items: [...s.items, item] };
      }),

      removeItem: (productId) => set((s) => ({
        items: s.items.filter((i) => i.productId !== productId),
      })),

      updateQty: (productId, qty) => set((s) => ({
        items: s.items.map((i) =>
          i.productId === productId ? { ...i, quantity: Math.max(1, qty) } : i
        ),
      })),

      clear: () => set({ items: [] }),

      total: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),

      count: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    {
      name:    "cotisshop_cart",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

/** Retourne la mensualité la plus basse pour un article (null si non éligible) */
export function itemMonthly(item: CartItem): number | null {
  if (!item.cotisationEnabled || item.maxMonths < 3) return null;
  return calculateMonthly(item.price * item.quantity, item.maxMonths, item.interestRate);
}
