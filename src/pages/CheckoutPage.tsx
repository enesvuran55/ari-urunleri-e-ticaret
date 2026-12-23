import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Info, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { createOrderDoc, fetchUserAddresses } from '../services/firestoreService';
import { Address, OrderRecord, PaymentMethod, ShippingMethod } from '../types';
import { formatCurrencyTRY, updateDocumentMeta } from '../utils/format';

export function CheckoutPage() {
  const { user, signInWithGoogle } = useAuth();
  const {
    cart,
    products,
    settings,
    cartSubtotal,
    appliedCoupon,
    discountAmount,
    clearCart,
    showToast,
  } = useStore();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [invoiceType, setInvoiceType] = useState<'bireysel' | 'kurumsal'>('bireysel');
  const [companyName, setCompanyName] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [taxOffice, setTaxOffice] = useState('');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('demo_card');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    updateDocumentMeta('Ödeme ve Sipariş Tamamlama | Kovan & Öz', 'Güvenli sipariş oluşturma ve teslimat bilgileri.');
  }, []);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.displayName || '');
      setEmail((prev) => prev || user.email || '');
      fetchUserAddresses(user.uid)
        .then(setSavedAddresses)
        .catch(() => {});
    }
  }, [user]);

  const detailedItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const baseShipping =
    discountedSubtotal >= settings.freeShippingThreshold ? 0 : settings.standardShippingFee;
  const shippingFee =
    shippingMethod === 'cold_chain' ? settings.coldChainFee || 95 : baseShipping;
  const total = discountedSubtotal + shippingFee;

  const applySavedAddress = (addr: Address) => {
    setCustomerName(addr.recipientName);
    setPhone(addr.phone);
    setCity(addr.city);
    setDistrict(addr.district);
    setPostalCode(addr.postalCode || '');
    setAddress(addr.addressLine);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      setErrorMsg('Lütfen Mesafeli Satış Sözleşmesi ve Ön Bilgilendirme Formu onayını işaretleyiniz.');
      return;
    }
    if (detailedItems.length === 0) {
      setErrorMsg('Sepetinizde ürün bulunmuyor.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);

    const orderNumber = `KO-${Math.floor(10000 + Math.random() * 89999)}`;
    const orderRecord: OrderRecord = {
      id: orderNumber,
      orderNumber,
      userId: user?.uid || 'guest-demo',
      status: paymentMethod === 'transfer' ? 'odeme_bekleniyor' : 'yeni_siparis',
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      district: district.trim(),
      address: address.trim(),
      postalCode: postalCode.trim(),
      invoiceType,
      companyName: invoiceType === 'kurumsal' ? companyName.trim() : '',
      taxNumber: invoiceType === 'kurumsal' ? taxNumber.trim() : '',
      taxOffice: invoiceType === 'kurumsal' ? taxOffice.trim() : '',
      paymentMethod,
      shippingMethod,
      couponCode: appliedCoupon?.code || '',
      discountAmount,
      subtotal: cartSubtotal,
      shippingFee,
      total,
      isDemoOrder: paymentMethod === 'demo_card' || !user,
      items: detailedItems.map((entry) => ({
        productId: entry.product.id,
        name: entry.product.name,
        netWeight: entry.product.netWeight,
        quantity: entry.quantity,
        unitPrice: entry.product.price,
        imageUrl: entry.product.imageUrl,
      })),
      createdAt: new Date().toISOString(),
    };

    try {
      if (user) {
        await createOrderDoc(orderRecord);
      } else {
        const localRaw = window.localStorage.getItem('kovan_oz_guest_orders') || '[]';
        const list = JSON.parse(localRaw);
        list.unshift(orderRecord);
        window.localStorage.setItem('kovan_oz_guest_orders', JSON.stringify(list));
      }
      clearCart();
      setCompletedOrder(orderRecord);
      showToast(`Sipariş #${orderNumber} oluşturuldu`);
    } catch {
      setErrorMsg('Sipariş kaydedilirken bir sorun oluştu. Lütfen tekrar deneyin.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 flex flex-col gap-6">
        <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8 flex flex-col gap-4">
          <CheckCircle2 className="w-10 h-10 text-light-primary" strokeWidth={1.75} />
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-light-on-surface">
            Sipariş #{completedOrder.orderNumber} Alındı
          </h1>
          <p className="font-body text-sm leading-[22px] text-light-on-surface-variant">
            {completedOrder.isDemoOrder
              ? 'Bu sipariş demo ödeme / misafir akışıyla oluşturulmuştur; gerçek kart çekimi yapılmamıştır.'
              : 'Siparişiniz hesabınıza kaydedilmiştir ve hazırlanma sürecine alınmıştır.'}
          </p>

          <div className="border-y border-light-outline-variant py-4 flex flex-col gap-2 text-sm">
            {completedOrder.items.map((item) => (
              <div key={item.productId} className="flex justify-between gap-2">
                <span>
                  {item.quantity}× {item.name}
                </span>
                <span className="font-mono tabular-nums">
                  {formatCurrencyTRY(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
            <div className="flex justify-between pt-2 border-t border-light-outline-variant/60 font-title font-semibold text-base">
              <span>Toplam</span>
              <span className="tabular-nums">{formatCurrencyTRY(completedOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/hesabim?tab=siparisler"
              className="px-5 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium"
            >
              Siparişlerimi Gör
            </Link>
            <Link
              to="/urunler"
              className="px-5 py-2.5 rounded-[4px] border border-light-outline-variant text-sm font-label font-medium text-light-on-surface"
            >
              Alışverişe Devam Et
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-10 sm:py-14">
      <h1 className="font-headline text-[30px] sm:text-[38px] font-semibold text-light-on-surface mb-6">
        Sipariş Tamamlama
      </h1>

      {!user && (
        <div className="mb-6 rounded-[4px] border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-light-on-surface-variant">
            <Info className="w-4 h-4 text-light-secondary shrink-0" />
            <span>
              Siparişinizi hesabınızda ve bulut veritabanında saklamak için giriş yapabilirsiniz.
            </span>
          </div>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="px-4 py-1.5 rounded-[4px] bg-light-primary text-light-on-primary text-xs font-label font-medium cursor-pointer"
          >
            Google ile Giriş Yap
          </button>
        </div>
      )}

      {detailedItems.length === 0 ? (
        <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low p-10 text-center">
          <p className="text-sm text-light-on-surface-variant mb-4">Sepetinizde ürün bulunmuyor.</p>
          <Link to="/urunler" className="px-5 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium">
            Ürünleri Keşfet
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-6">
            {errorMsg && (
              <div role="alert" className="rounded-[4px] border border-light-error/40 bg-light-error-container/60 p-3 text-xs font-medium text-light-on-error-container">
                {errorMsg}
              </div>
            )}

            {/* 1. İletişim & 2. Teslimat */}
            <section className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-title text-base font-semibold border-b border-light-outline-variant pb-3">
                1. İletişim ve Teslimat Adresi
              </h2>

              {savedAddresses.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="px-3 py-1.5 rounded-[4px] border border-light-outline-variant text-xs font-label font-medium hover:border-light-primary cursor-pointer"
                    >
                      Kayıtlı: {addr.title} ({addr.city})
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Ad Soyad *" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary" />
                <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Telefon (05XX...) *" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary" />
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-posta *" className="sm:col-span-2 rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary" />
                <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="İl *" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary" />
                <input required value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="İlçe *" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary" />
                <textarea required rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Açık adres (Mahalle, sokak, bina, daire) *" className="sm:col-span-2 rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary resize-none" />
                <input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="Posta Kodu" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-light-primary" />
              </div>
            </section>

            {/* 3. Fatura */}
            <section className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-title text-base font-semibold border-b border-light-outline-variant pb-3">
                2. Fatura Bilgileri
              </h2>
              <div className="flex gap-4 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={invoiceType === 'bireysel'} onChange={() => setInvoiceType('bireysel')} className="accent-[#033621]" />
                  <span>Bireysel</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={invoiceType === 'kurumsal'} onChange={() => setInvoiceType('kurumsal')} className="accent-[#033621]" />
                  <span>Kurumsal</span>
                </label>
              </div>
              {invoiceType === 'kurumsal' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Firma Ünvanı" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                  <input value={taxOffice} onChange={(e) => setTaxOffice(e.target.value)} placeholder="Vergi Dairesi" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                  <input value={taxNumber} onChange={(e) => setTaxNumber(e.target.value)} placeholder="Vergi Numarası" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm font-mono" />
                </div>
              )}
            </section>

            {/* 4. Kargo & 5. Ödeme */}
            <section className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-title text-base font-semibold border-b border-light-outline-variant pb-3">
                3. Kargo ve Ödeme Yöntemi
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <label className={`p-3 rounded-[4px] border cursor-pointer ${shippingMethod === 'standard' ? 'border-light-primary bg-light-surface-variant/30' : 'border-light-outline-variant'}`}>
                  <input type="radio" className="accent-[#033621] mr-2" checked={shippingMethod === 'standard'} onChange={() => setShippingMethod('standard')} />
                  <span>Standart Koruyucu Kargo ({baseShipping === 0 ? 'Ücretsiz' : formatCurrencyTRY(baseShipping)})</span>
                </label>
                <label className={`p-3 rounded-[4px] border cursor-pointer ${shippingMethod === 'cold_chain' ? 'border-light-primary bg-light-surface-variant/30' : 'border-light-outline-variant'}`}>
                  <input type="radio" className="accent-[#033621] mr-2" checked={shippingMethod === 'cold_chain'} onChange={() => setShippingMethod('cold_chain')} />
                  <span>Isı Yalıtımlı Soğuk Zincir ({formatCurrencyTRY(settings.coldChainFee || 95)})</span>
                </label>
              </div>

              <div className="flex flex-col gap-2.5 text-sm pt-2">
                <label className={`p-3.5 rounded-[4px] border cursor-pointer flex items-start gap-2.5 ${paymentMethod === 'demo_card' ? 'border-light-primary bg-light-surface-variant/30' : 'border-light-outline-variant'}`}>
                  <input type="radio" className="accent-[#033621] mt-1" checked={paymentMethod === 'demo_card'} onChange={() => setPaymentMethod('demo_card')} />
                  <div>
                    <span className="font-medium block">Kredi / Banka Kartı (iyzico / PayTR Demo Akışı)</span>
                    <span className="text-xs text-light-on-surface-variant">
                      Canlı ödeme sağlayıcı anahtarları henüz yapılandırılmamıştır. Bu seçenek demo sipariş oluşturur; gerçek kart tahsilatı yapılmaz.
                    </span>
                  </div>
                </label>
                <label className={`p-3.5 rounded-[4px] border cursor-pointer flex items-center gap-2.5 ${paymentMethod === 'transfer' ? 'border-light-primary bg-light-surface-variant/30' : 'border-light-outline-variant'}`}>
                  <input type="radio" className="accent-[#033621]" checked={paymentMethod === 'transfer'} onChange={() => setPaymentMethod('transfer')} />
                  <span>Havale / EFT</span>
                </label>
                <label className={`p-3.5 rounded-[4px] border cursor-pointer flex items-center gap-2.5 ${paymentMethod === 'cod' ? 'border-light-primary bg-light-surface-variant/30' : 'border-light-outline-variant'}`}>
                  <input type="radio" className="accent-[#033621]" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                  <span>Kapıda Ödeme</span>
                </label>
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-4 sticky top-24">
            <h2 className="font-title text-base font-semibold border-b border-light-outline-variant pb-3">
              Sipariş Özeti
            </h2>
            <div className="flex flex-col gap-2 text-xs sm:text-sm max-h-60 overflow-y-auto">
              {detailedItems.map(({ product, quantity }) => (
                <div key={product.id} className="flex justify-between gap-2">
                  <span className="text-light-on-surface-variant truncate">
                    {quantity}× {product.name}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatCurrencyTRY(product.price * quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-1.5 text-sm border-t border-light-outline-variant pt-3">
              <div className="flex justify-between text-light-on-surface-variant">
                <span>Ara Toplam</span>
                <span className="tabular-nums">{formatCurrencyTRY(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-light-primary">
                  <span>İndirim ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">-{formatCurrencyTRY(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-light-on-surface-variant">
                <span>Kargo</span>
                <span className="tabular-nums">{shippingFee === 0 ? 'Ücretsiz' : formatCurrencyTRY(shippingFee)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-light-outline-variant font-title font-semibold text-base">
                <span>Toplam</span>
                <span className="tabular-nums">{formatCurrencyTRY(total)}</span>
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-light-on-surface-variant cursor-pointer">
              <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="accent-[#033621] mt-0.5" />
              <span>
                <Link to="/on-bilgilendirme" className="text-light-primary underline">Ön Bilgilendirme Formu</Link> ve{' '}
                <Link to="/mesafeli-satis" className="text-light-primary underline">Mesafeli Satış Sözleşmesi</Link>’ni onaylıyorum.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-[4px] bg-light-primary text-light-on-primary font-label text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{submitting ? 'Kaydediliyor...' : 'Siparişi Onayla'}</span>
            </button>
          </aside>
        </form>
      )}
    </div>
  );
}
