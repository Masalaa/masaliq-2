import { useEffect, useState } from 'react';

export interface CartItem {
  id: string;
  name: string;
  variant: string;
  price: number;
  image: string;
  quantity: number;
}

export const FREE_SHIPPING_THRESHOLD = 45;
const STORAGE_KEY = 'masaliq_cart_v1';
const CART_EVENT = 'masaliq:cart-change';
const DRAWER_EVENT = 'masaliq:cart-drawer';

let memoryItems: CartItem[] | null = null;
let drawerOpenState = false;

function readStorage(): CartItem[] {
  if (typeof window === 'undefined') return [];
  if (memoryItems !== null) return memoryItems;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      memoryItems = [];
      return memoryItems;
    }
    const parsed = JSON.parse(raw);
    memoryItems = Array.isArray(parsed) ? parsed : [];
    return memoryItems;
  } catch {
    memoryItems = [];
    return memoryItems;
  }
}

function writeStorage(next: CartItem[]) {
  memoryItems = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: next }));
  }
}

export function getCartItems(): CartItem[] {
  return readStorage();
}

export function addToCart(item: Omit<CartItem, 'quantity'>, qty = 1, openDrawer = true) {
  const current = readStorage();
  const existing = current.find((c) => c.id === item.id);
  const next = existing
    ? current.map((c) =>
        c.id === item.id ? { ...c, quantity: c.quantity + qty } : c,
      )
    : [...current, { ...item, quantity: qty }];
  writeStorage(next);
  if (openDrawer) setCartOpen(true);
}

export function updateCartQty(id: string, delta: number) {
  const current = readStorage();
  const next = current
    .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
    .filter((c) => c.quantity > 0);
  writeStorage(next);
}

export function removeFromCart(id: string) {
  writeStorage(readStorage().filter((c) => c.id !== id));
}

export function clearCart() {
  writeStorage([]);
}

export function setCartOpen(open: boolean) {
  drawerOpenState = open;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DRAWER_EVENT, { detail: open }));
  }
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    setItems(readStorage());

    const onCartChange = (e: Event) => {
      const detail = (e as CustomEvent<CartItem[]>).detail;
      setItems(Array.isArray(detail) ? detail : readStorage());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        memoryItems = null;
        setItems(readStorage());
      }
    };

    window.addEventListener(CART_EVENT, onCartChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CART_EVENT, onCartChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return { items, itemCount, subtotal };
}

export function useCartDrawerOpen() {
  const [isOpen, setIsOpen] = useState(drawerOpenState);

  useEffect(() => {
    const onToggle = (e: Event) => {
      setIsOpen(Boolean((e as CustomEvent<boolean>).detail));
    };
    window.addEventListener(DRAWER_EVENT, onToggle);
    return () => window.removeEventListener(DRAWER_EVENT, onToggle);
  }, []);

  return [isOpen, setCartOpen] as const;
}
