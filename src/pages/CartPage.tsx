import { FormEvent, useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { formatCurrencyTRY, updateDocumentMeta } from '../utils/format';

export function CartPage() {
  const {
    cart,
    products,
    settings,
    cartSubtotal,
    appliedCoupon,
    discountAmount,
    updateCartQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState('');

  useEffect(() => {
    updateDocumentMeta('Alışveriş Sepeti | Kovan & Öz', 'Sepetinizi düzenleyin ve indirim kodu uygulayın.');
  }, []);

  const detailed = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  const subtotalAfterDiscount = Math.max(0, cartSubtotal - discountAmount);
  const shippingFee =
    detailed.length === 0 || subtotalAfterDiscount >= settings.freeShippingThreshold
      ? 0
      : settings.standardShippingFee;
  const total = subtotalAfterDiscount + shippingFee;

  const handleCoupon = async (e: FormEvent) => {
    e.preventDefault();
    const res = await applyCoupon(couponInput);
    setCouponMsg(res.message);
    if (res.ok) setCouponInput('');
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-10 sm:py-14">
      <h1 className="font-headline text-[30px] sm:text-[38px] font-semibold text-light-on-surface mb-8">
        Alışveriş Sepeti
      </h1>

      {detailed.length === 0 ? (
        <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low p-12 text-center flex flex-col items-center gap-3">
          <ShoppingBag className="w-10 h-10 text-light-outline" strokeWidth={1.5} />
          <h2 className="font-headline text-xl font-semibold">Sepetiniz boş</h2>
          <p className="font-body text-sm text-light-on-surface-variant max-w-md">
            Doğal ham bal ve arı ürünleri seçkimizi keşfetmek için mağaza sayfamıza geçebilirsiniz.
          </p>
          <Link
            to="/urunler"
            className="mt-2 px-6 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium hover:bg-light-primary-container"
          >
            Ürünleri Keşfet
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-4">
            {detailed.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
              >
                <div className="w-24 h-20 rounded-[4px] border border-light-outline-variant bg-light-surface-container-low overflow-hidden shrink-0">
                  <SafeImage src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <Link
                    to={`/urun/${product.id}`}
                    className="font-title text-base font-semibold text-light-on-surface hover:text-light-primary"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-light-on-surface-variant">
                    {product.netWeight} · Parti: <span className="font-mono">{product.batchCode}</span>
                  </p>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="inline-flex items-center rounded-[4px] border border-light-outline-variant">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(product.id, -1)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
                      aria-label="Azalt"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono text-xs tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(product.id, 1)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
                      aria-label="Artır"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="font-title text-base font-semibold tabular-nums min-w-[90px] text-right">
                    {formatCurrencyTRY(product.price * quantity)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromCart(product.id)}
                    aria-label="Sepetten sil"
                    className="p-1.5 text-light-on-surface-variant hover:text-light-error cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-5">
            <h2 className="font-title text-base font-semibold border-b border-light-outline-variant pb-3">
              Sipariş Özeti
            </h2>

            <form onSubmit={handleCoupon} className="flex flex-col gap-2">
              <label htmlFor="cart-coupon" className="text-xs font-label font-medium text-light-on-surface">
                İndirim Kodu
              </label>
              <div className="flex gap-2">
                <input
                  id="cart-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Ör. KOVAN10"
                  className="flex-1 rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm uppercase font-mono focus:outline-none focus:border-light-primary"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[4px] border border-light-primary text-light-primary text-xs font-label font-medium hover:bg-light-primary hover:text-light-on-primary transition-colors cursor-pointer"
                >
                  Uygula
                </button>
              </div>
              {couponMsg && <p className="text-xs text-light-secondary">{couponMsg}</p>}
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-light-primary bg-light-surface-variant/50 px-3 py-1.5 rounded-[4px]">
                  <span className="font-mono font-medium">{appliedCoupon.code} aktif</span>
                  <button type="button" onClick={removeCoupon} className="cursor-pointer" aria-label="Kodu kaldır">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </form>

            <div className="flex flex-col gap-2 text-sm border-t border-light-outline-variant pt-4">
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
              <div className="flex justify-between text-light-on-surface-variant">
                <span>Kargo</span>
                <span className="tabular-nums">
                  {shippingFee === 0 ? 'Ücretsiz' : formatCurrencyTRY(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-light-outline-variant font-title font-semibold text-base text-light-on-surface">
                <span>Genel Toplam</span>
                <span className="tabular-nums">{formatCurrencyTRY(total)}</span>
              </div>
            </div>

            <Link
              to="/odeme"
              className="w-full text-center py-3 rounded-[4px] bg-light-primary text-light-on-primary font-label text-sm font-medium hover:bg-light-primary-container transition-colors"
            >
              Ödeme Adımına Geç
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
