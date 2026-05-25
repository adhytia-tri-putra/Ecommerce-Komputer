import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  imageUrl?: string | null;
  stock?: number;
  quantity: number;
};

type CartItemInput = Omit<CartItem, "quantity"> & {
  quantity?: number;
};

type CartState = {
  items: CartItem[];
  addItem: (item: CartItemInput) => void;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: () => number;
  totalPrice: () => number;
};

function clampCartQuantity(quantity: number, stock?: number) {
  const safeQuantity = Math.max(0, Math.floor(quantity));

  if (typeof stock === "number") {
    return Math.min(safeQuantity, Math.max(0, stock));
  }

  return safeQuantity;
}

export function getCartTotalItems(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotalPrice(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const existing = state.items.find((i) => i.productId === item.productId);
          const requestedQuantity = Math.max(1, Math.floor(item.quantity ?? 1));

          if (existing) {
            const quantity = clampCartQuantity(
              existing.quantity + requestedQuantity,
              item.stock ?? existing.stock,
            );

            return {
              items: state.items.map((i) =>
                i.productId === item.productId
                  ? {
                      ...i,
                      ...item,
                      quantity,
                    }
                  : i,
              ).filter((i) => i.quantity > 0),
            };
          }

          const quantity = clampCartQuantity(requestedQuantity, item.stock);
          if (quantity <= 0) return state;

          return { items: [...state.items, { ...item, quantity }] };
        }),
      removeItem: (productId) =>
        set((state) => ({ items: state.items.filter((i) => i.productId !== productId) })),
      setQuantity: (productId, quantity) =>
        set((state) => ({
          items: state.items
            .map((i) =>
              i.productId === productId
                ? { ...i, quantity: clampCartQuantity(quantity, i.stock) }
                : i,
            )
            .filter((i) => i.quantity > 0),
        })),
      clearCart: () => set({ items: [] }),
      totalItems: () => getCartTotalItems(get().items),
      totalPrice: () => getCartTotalPrice(get().items),
    }),
    {
      name: "ecommerce-cart-store",
    },
  ),
);
