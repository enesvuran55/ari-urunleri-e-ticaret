import { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatCurrencyTRY } from '../utils/format';
import { SafeImage } from './SafeImage';

export function CartDrawer() {
  const {
    cartDrawerOpen,
    setCartDrawerOpen,
    cart,
    products,
    settings,
    cartSubtotal,
    discountAmount,
    updateCartQuantity,
    removeFromCart,
  } = useStore();

  useEffect(() => {
    if (!cartDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartDrawerOpen, setCartDrawerOpen]);

  if (!cartDrawerOpen) return null;

  const detailed = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  const threshold = settings.freeShippingThreshold;
  const remaining = Math.max(0, threshold - cartSubtotal);
  const progress = threshold > 0 ? Math.min(100, (cartSubtotal / threshold) * 100) : 100;
  const totalAfterDiscount = Math.max(0, cartSubtotal - discountAmount);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-light-on-surface/50 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Alışveriş sepeti"
      onClick={() => setCartDrawerOpen(false)}
    >
      <div
        className="w-full max-w-md h-full bg-light-surface border-l border-light-outline-variant flex flex-col animate-drawer-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between">
          <h2 className="font-headline text-xl font-semibold text-light-on-surface">Sepetim</h2>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Sepeti kapat"
            className="w-9 h-9 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {detailed.length > 0 && (
          <div className="px-5 py-3 bg-light-surface-container-low border-b border-light-outline-variant flex flex-col gap-2">
            <p className="font-body text-xs text-light-on-surface-variant tabular-nums">
              {remaining <= 0 ? (
                <span className="font-medium text-light-primary">
                  Ücretsiz kargo hakkı kazandınız.
                </span>
              ) : (
                <>
                  Ücretsiz kargo için{' '}
                  <strong className="font-medium text-light-on-surface">
                    {formatCurrencyTRY(remaining)}
                  </strong>{' '}
                  daha ekleyin.
                </>
              )}
            </p>
            <div className="h-1.5 w-full rounded-[2px] bg-light-surface-container-highest overflow-hidden">
              <div
                className="h-full w-full bg-light-primary origin-left transition-transform duration-200"
                style={{ transform: `scaleX(${progress / 100})` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {detailed.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-12">
              <ShoppingBag className="w-10 h-10 text-light-outline" strokeWidth={1.5} />
              <p className="font-headline text-lg font-semibold text-light-on-surface">
                Sepetiniz şu an boş
              </p>
              <p className="font-body text-sm text-light-on-surface-variant max-w-xs">
                Anadolu’nun doğal ham bal ve arı ürünlerini keşfetmek için mağazayı ziyaret edin.
              </p>
              <Link
                to="/urunler"
                onClick={() => setCartDrawerOpen(false)}
                className="mt-2 px-5 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary font-label text-sm font-medium hover:bg-light-primary-container"
              >
                Ürünleri Keşfet
              </Link>
            </div>
          ) : (
            detailed.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="flex gap-3.5 pb-4 border-b border-light-outline-variant/80 last:border-b-0"
              >
                <div className="w-20 h-20 rounded-[4px] border border-light-outline-variant bg-light-surface-container-low overflow-hidden shrink-0">
                  <SafeImage
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/urun/${product.id}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="font-title text-sm font-semibold text-light-on-surface hover:text-light-primary truncate block"
                      >
                        {product.name}
                      </Link>
                      <span className="font-body text-xs text-light-on-surface-variant tabular-nums">
                        {product.netWeight} · {formatCurrencyTRY(product.price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label="Ürünü sil"
                      className="p-1 text-light-on-surface-variant hover:text-light-error cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, -1)}
                        aria-label="Azalt"
                        className="w-7 h-7 flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs tabular-nums">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, 1)}
                        aria-label="Artır"
                        className="w-7 h-7 flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-title text-sm font-semibold tabular-nums">
                      {formatCurrencyTRY(product.price * quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {detailed.length > 0 && (
          <div className="p-5 border-t border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3">
            <div className="flex flex-col gap-1 text-sm">
              <div className="flex justify-between text-light-on-surface-variant">
                <span>Ara Toplam</span>
                <span className="tabular-nums">{formatCurrencyTRY(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-light-primary">
                  <span>İndirim</span>
                  <span className="tabular-nums">-{formatCurrencyTRY(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-light-outline-variant font-title font-semibold text-base text-light-on-surface">
                <span>Toplam</span>
                <span className="tabular-nums">{formatCurrencyTRY(totalAfterDiscount)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/sepet"
                onClick={() => setCartDrawerOpen(false)}
                className="text-center py-2.5 rounded-[4px] border border-light-outline-variant font-label text-sm font-medium text-light-on-surface hover:bg-light-surface-container transition-colors"
              >
                Sepete Git
              </Link>
              <Link
                to="/odeme"
                onClick={() => setCartDrawerOpen(false)}
                className="text-center py-2.5 rounded-[4px] bg-light-primary font-label text-sm font-medium text-light-on-primary hover:bg-light-primary-container transition-colors"
              >
                Ödemeye Geç
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
