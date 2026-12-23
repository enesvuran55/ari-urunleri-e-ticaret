import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { testConnection } from '../services/firebase';
import {
  fetchLabReports,
  fetchProducts,
  fetchRegions,
  fetchStorefrontSettings,
  fetchUserFavorites,
  toggleUserFavoriteDoc,
  validateCouponCode,
} from '../services/firestoreService';
import {
  DEFAULT_SETTINGS,
  SEED_LAB_REPORTS,
  SEED_PRODUCTS,
  SEED_REGIONS,
} from '../services/seedData';
import { CartItem, Coupon, LabReport, Product, RegionOrigin, StorefrontSettings } from '../types';
import { useAuth } from './AuthContext';

const CART_KEY = 'kovan_oz_cart_v2';
const FAV_KEY = 'kovan_oz_favs_v2';

interface StoreContextValue {
  products: Product[];
  labReports: LabReport[];
  regions: RegionOrigin[];
  settings: StorefrontSettings;
  loading: boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  favorites: string[];
  appliedCoupon: Coupon | null;
  discountAmount: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  activeLabReport: LabReport | null;
  setActiveLabReport: (report: LabReport | null) => void;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  updateCartQuantity: (productId: string, delta: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  refreshCatalog: () => Promise<void>;
  showToast: (message: string, variant?: 'success' | 'info') => void;
  getReportForProduct: (product: Product) => LabReport | undefined;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [labReports, setLabReports] = useState<LabReport[]>(SEED_LAB_REPORTS);
  const [regions, setRegions] = useState<RegionOrigin[]>(SEED_REGIONS);
  const [settings, setSettings] = useState<StorefrontSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>(() => loadLocal<CartItem[]>(CART_KEY, []));
  const [favorites, setFavorites] = useState<string[]>(() => loadLocal<string[]>(FAV_KEY, []));
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [activeLabReport, setActiveLabReport] = useState<LabReport | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'info' } | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, variant: 'success' | 'info' = 'success') => {
    setToast({ message, variant });
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const refreshCatalog = useCallback(async () => {
    const [p, lr, rg, st] = await Promise.all([
      fetchProducts(false),
      fetchLabReports(false),
      fetchRegions(),
      fetchStorefrontSettings(),
    ]);
    setProducts(p);
    setLabReports(lr);
    setRegions(rg);
    setSettings(st);
    setLoading(false);
  }, []);

  useEffect(() => {
    testConnection();
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setFavorites(loadLocal<string[]>(FAV_KEY, []));
      return;
    }
    let active = true;
    fetchUserFavorites(user.uid).then((remote) => {
      if (active) setFavorites(remote);
    });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    if (!authReady || user) return;
    try {
      window.localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites, authReady, user]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const prod = products.find((p) => p.id === item.productId);
        return sum + (prod ? prod.price * item.quantity : 0);
      }, 0),
    [cart, products]
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal < appliedCoupon.minCartAmount) return 0;
    if (appliedCoupon.discountType === 'percent') {
      return Math.min(cartSubtotal, Math.round((cartSubtotal * appliedCoupon.value) / 100));
    }
    return Math.min(cartSubtotal, appliedCoupon.value);
  }, [appliedCoupon, cartSubtotal]);

  const addToCart = useCallback(
    (product: Product, quantity = 1, openDrawer = false) => {
      if (product.stock <= 0) {
        showToast('Bu ürün şu an stokta bulunmuyor', 'info');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          return prev.map((i) =>
            i.productId === product.id
              ? { ...i, quantity: Math.min(product.stock, i.quantity + quantity) }
              : i
          );
        }
        return [...prev, { productId: product.id, quantity: Math.min(product.stock, quantity) }];
      });
      showToast(`${product.name} sepete eklendi`);
      if (openDrawer) setCartDrawerOpen(true);
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const toggleFavorite = useCallback(
    async (productId: string) => {
      const exists = favorites.includes(productId);
      setFavorites((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
      showToast(exists ? 'Favorilerden çıkarıldı' : 'Favorilere eklendi', 'info');
      if (user) {
        try {
          await toggleUserFavoriteDoc(user.uid, productId, !exists);
        } catch {
          // Local wishlist still updated
        }
      }
    },
    [favorites, user, showToast]
  );

  const applyCoupon = useCallback(
    async (code: string): Promise<{ ok: boolean; message: string }> => {
      const coupon = await validateCouponCode(code);
      if (!coupon) {
        return { ok: false, message: 'Geçersiz veya süresi dolmuş indirim kodu.' };
      }
      if (cartSubtotal < coupon.minCartAmount) {
        return {
          ok: false,
          message: `Bu kod en az ₺${coupon.minCartAmount.toLocaleString('tr-TR')} sepet tutarında geçerlidir.`,
        };
      }
      setAppliedCoupon(coupon);
      return { ok: true, message: `${coupon.code} indirim kodu uygulandı.` };
    },
    [cartSubtotal]
  );

  const removeCoupon = useCallback(() => setAppliedCoupon(null), []);

  const getReportForProduct = useCallback(
    (product: Product) =>
      labReports.find((r) => r.batchCode === product.batchCode) ||
      labReports.find((r) => r.productId === product.id),
    [labReports]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        labReports,
        regions,
        settings,
        loading,
        cart,
        cartCount,
        cartSubtotal,
        favorites,
        appliedCoupon,
        discountAmount,
        cartDrawerOpen,
        setCartDrawerOpen,
        activeLabReport,
        setActiveLabReport,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleFavorite,
        applyCoupon,
        removeCoupon,
        refreshCatalog,
        showToast,
        getReportForProduct,
      }}
    >
      {children}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-20 right-4 sm:right-6 z-50 rounded-[4px] border px-4 py-3 flex items-center gap-2.5 shadow-[0_8px_24px_rgba(3,54,33,0.18)] animate-toast-in ${
            toast.variant === 'success'
              ? 'bg-light-primary border-light-primary text-light-on-primary'
              : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface'
          }`}
        >
          {toast.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-light-on-primary-container" strokeWidth={2} />
          ) : (
            <Info className="w-4 h-4 shrink-0 text-light-secondary" strokeWidth={2} />
          )}
          <span className="font-label text-sm font-medium">{toast.message}</span>
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
