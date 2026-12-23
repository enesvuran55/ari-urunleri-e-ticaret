import { FormEvent, useEffect, useState } from 'react';
import { Heart, Minus, Plus, ShieldCheck, ShoppingCart, Star } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { fetchReviewsForProduct, submitReview } from '../services/firestoreService';
import { Review } from '../types';
import { CATEGORY_LABELS, formatCurrencyTRY, updateDocumentMeta } from '../utils/format';

type DetailTab =
  | 'aciklama'
  | 'ozellikler'
  | 'hikaye'
  | 'analiz'
  | 'kullanim'
  | 'kargo'
  | 'yorumlar';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    products,
    labReports,
    addToCart,
    favorites,
    toggleFavorite,
    setActiveLabReport,
    showToast,
  } = useStore();

  const product = products.find((p) => p.id === id);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('aciklama');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    setActiveTab('aciklama');
    if (product) {
      updateDocumentMeta(
        product.seoTitle || `${product.name} | Kovan & Öz`,
        product.seoDescription || product.description,
        {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description,
          sku: product.sku,
          offers: {
            '@type': 'Offer',
            price: product.price,
            priceCurrency: 'TRY',
            availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
        }
      );
      fetchReviewsForProduct(product.id).then(setReviews);
    }
  }, [product]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <h1 className="font-headline text-3xl font-semibold">Ürün bulunamadı</h1>
        <Link
          to="/urunler"
          className="px-5 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium"
        >
          Mağazaya Dön
        </Link>
      </div>
    );
  }

  const gallery = product.images && product.images.length > 0 ? product.images : [product.imageUrl];
  const matchedReports = labReports.filter(
    (r) => r.productId === product.id || r.batchCode === product.batchCode
  );
  const isFav = favorites.includes(product.id);
  const hasDiscount =
    typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.price;

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/hesabim');
      return;
    }
    if (comment.trim().length < 5) {
      showToast('Lütfen en az 5 karakterlik bir değerlendirme yazınız.', 'info');
      return;
    }
    setSubmittingRev(true);
    try {
      await submitReview({
        productId: product.id,
        productName: product.name,
        userId: user.uid,
        authorName: user.displayName || 'Müşteri',
        rating,
        comment: comment.trim(),
      });
      setComment('');
      showToast('Yorumunuz alındı. Yönetici onayından sonra yayınlanacaktır.');
    } catch {
      showToast('Yorum gönderilemedi. Lütfen tekrar deneyin.', 'info');
    } finally {
      setSubmittingRev(false);
    }
  };

  const tabs: { id: DetailTab; label: string }[] = [
    { id: 'aciklama', label: 'Ürün Açıklaması' },
    { id: 'ozellikler', label: 'Ürün Özellikleri' },
    { id: 'hikaye', label: 'Hasat Hikâyesi' },
    { id: 'analiz', label: 'Laboratuvar Analizleri' },
    { id: 'kullanim', label: 'Kullanım ve Saklama' },
    { id: 'kargo', label: 'Kargo ve İade' },
    { id: 'yorumlar', label: `Değerlendirmeler (${reviews.length})` },
  ];

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Sayfa yolu" className="text-xs text-light-on-surface-variant mb-6 flex flex-wrap items-center gap-2">
        <Link to="/" className="hover:text-light-primary">Ana Sayfa</Link>
        <span>/</span>
        <Link to={`/kategori/${product.category}`} className="hover:text-light-primary">
          {CATEGORY_LABELS[product.category]}
        </Link>
        <span>/</span>
        <span className="text-light-on-surface">{product.name}</span>
      </nav>

      {/* Main split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-12">
        <div className="lg:col-span-6 flex flex-col gap-3">
          <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low overflow-hidden aspect-[4/3]">
            <SafeImage
              src={gallery[selectedImage] || product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-2.5">
              {gallery.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  className={`w-20 h-16 rounded-[4px] overflow-hidden border cursor-pointer ${
                    i === selectedImage ? 'border-light-primary' : 'border-light-outline-variant opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-light-secondary tabular-nums">
            <span>{CATEGORY_LABELS[product.category]}</span>
            <span>·</span>
            <span>Parti: {product.batchCode}</span>
            <span>·</span>
            <span>SKU: {product.sku}</span>
          </div>

          <h1 className="font-headline text-[28px] sm:text-[36px] leading-[1.18] font-semibold text-light-on-surface text-balance">
            {product.name}
          </h1>

          <div className="flex items-baseline gap-3">
            <span className="font-title text-[28px] font-semibold text-light-on-surface tabular-nums">
              {formatCurrencyTRY(product.price)}
            </span>
            {hasDiscount && (
              <span className="font-mono text-base text-light-on-surface-variant line-through tabular-nums">
                {formatCurrencyTRY(product.compareAtPrice!)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-y border-light-outline-variant py-4 text-xs sm:text-[13px]">
            <div>
              <span className="block text-light-on-surface-variant">Net Miktar</span>
              <span className="font-medium text-light-on-surface">{product.netWeight}</span>
            </div>
            <div>
              <span className="block text-light-on-surface-variant">Üretim Yöresi</span>
              <span className="font-medium text-light-on-surface">{product.region}</span>
            </div>
            <div>
              <span className="block text-light-on-surface-variant">Stok Durumu</span>
              <span className={`font-medium ${product.stock > 0 ? 'text-light-primary' : 'text-light-error'}`}>
                {product.stock > 0 ? `Stokta (${product.stock} adet)` : 'Tükendi'}
              </span>
            </div>
          </div>

          <p className="font-body text-sm sm:text-[15px] leading-[24px] text-light-on-surface-variant">
            {product.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="inline-flex items-center rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest">
              <button
                type="button"
                aria-label="Adet azalt"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-11 flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-mono text-sm tabular-nums">{quantity}</span>
              <button
                type="button"
                aria-label="Adet artır"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="w-10 h-11 flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product, quantity, true)}
              className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[4px] bg-light-primary text-light-on-primary font-label text-sm font-medium hover:bg-light-primary-container disabled:opacity-50 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Sepete Ekle</span>
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => {
                addToCart(product, quantity, false);
                navigate('/odeme');
              }}
              className="px-5 py-3 rounded-[4px] bg-light-secondary text-light-on-secondary font-label text-sm font-medium hover:bg-light-secondary-container hover:text-light-on-secondary-container disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              Hemen Satın Al
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              aria-label="Favorilere ekle"
              className={`w-11 h-11 rounded-[4px] border flex items-center justify-center cursor-pointer ${
                isFav
                  ? 'bg-light-primary border-light-primary text-light-on-primary'
                  : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary'
              }`}
            >
              <Heart className="w-5 h-5" fill={isFav ? 'currentColor' : 'none'} />
            </button>
          </div>

          {matchedReports.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveLabReport(matchedReports[0])}
              className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium text-light-primary hover:underline underline-offset-4 w-fit cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Parti ({product.batchCode}) analiz belgesini görüntüle</span>
            </button>
          )}
        </div>
      </div>

      {/* 7 Detail Tabs */}
      <div className="border-t border-light-outline-variant pt-6">
        <div className="flex flex-wrap gap-1 border-b border-light-outline-variant mb-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-xs sm:text-sm font-label font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'border-light-primary text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="max-w-3xl text-sm leading-[24px] text-light-on-surface-variant flex flex-col gap-3">
          {activeTab === 'aciklama' && (
            <>
              <p className="text-light-on-surface">{product.description}</p>
              {product.tastingNotes && product.tastingNotes.length > 0 && (
                <p>
                  <strong className="text-light-on-surface">Tadım Notları:</strong>{' '}
                  {product.tastingNotes.join(' · ')}
                </p>
              )}
              <p className="text-xs pt-2">
                Yasal Uyarı: Bu ürün gıda niteliğindedir; herhangi bir hastalığın önlenmesi veya
                tedavisi amacıyla kullanılmaz.
              </p>
            </>
          )}

          {activeTab === 'ozellikler' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 border border-light-outline-variant rounded-[4px]">
                <span className="text-xs block">Kategori</span>
                <strong className="text-light-on-surface">{CATEGORY_LABELS[product.category]}</strong>
              </div>
              <div className="p-3 border border-light-outline-variant rounded-[4px]">
                <span className="text-xs block">Hasat Yılı / Dönem</span>
                <strong className="text-light-on-surface">{product.harvestYear} · {product.harvestSeason || 'Mevsimlik'}</strong>
              </div>
              <div className="p-3 border border-light-outline-variant rounded-[4px]">
                <span className="text-xs block">Rakım</span>
                <strong className="text-light-on-surface">{product.altitude || '—'}</strong>
              </div>
              <div className="p-3 border border-light-outline-variant rounded-[4px]">
                <span className="text-xs block">Parti Numarası</span>
                <strong className="font-mono text-light-on-surface">{product.batchCode}</strong>
              </div>
              {product.features && product.features.length > 0 && (
                <div className="sm:col-span-2 p-3 border border-light-outline-variant rounded-[4px]">
                  <span className="text-xs block mb-1">Öne Çıkan Nitelikler</span>
                  <span className="text-light-on-surface">{product.features.join(' · ')}</span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'hikaye' && (
            <p className="text-light-on-surface">
              {product.harvestStory || `${product.region} bölgesinden izlenebilir mevsimlik hasat.`}
            </p>
          )}

          {activeTab === 'analiz' && (
            <div className="flex flex-col gap-3">
              {matchedReports.length === 0 ? (
                <p>Bu parti için doğrulanmış laboratuvar belgesi henüz yüklenmemiştir.</p>
              ) : (
                matchedReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <span className="font-mono text-xs text-light-secondary">
                        Parti: {rep.batchCode}
                      </span>
                      <h3 className="font-title text-sm font-semibold text-light-on-surface">
                        {rep.laboratory}
                      </h3>
                      <p className="text-xs text-light-on-surface-variant">{rep.analysisDate}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveLabReport(rep)}
                      className="px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-xs font-label font-medium cursor-pointer"
                    >
                      Raporu Aç
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'kullanim' && (
            <>
              <p>
                <strong className="text-light-on-surface">Kullanım Önerisi:</strong>{' '}
                {product.usageNote || 'Serin ve ölçülü şekilde tüketilmesi önerilir.'}
              </p>
              <p>
                <strong className="text-light-on-surface">Saklama Koşulları:</strong>{' '}
                {product.storageNote || 'Doğrudan güneş ışığından uzak tutunuz.'}
              </p>
            </>
          )}

          {activeTab === 'kargo' && (
            <>
              <p>
                Siparişleriniz kırılmaya dayanıklı özel cam kavanoz koruyucu ambalajlarıyla gönderilir.
                Soğuk zincir gerektiren ürünlerde ısı yalıtımlı paketleme uygulanır.
              </p>
              <p>
                Ambalajı açılmamış ürünlerde yasal cayma hakkı çerçevesinde iade talebinizi{' '}
                <Link to="/iade-kosullari" className="text-light-primary underline">
                  İade ve Teslimat Koşulları
                </Link>{' '}
                sayfamızdan inceleyebilirsiniz.
              </p>
            </>
          )}

          {activeTab === 'yorumlar' && (
            <div className="flex flex-col gap-6">
              {reviews.length === 0 ? (
                <p>Bu ürün için henüz onaylanmış müşteri yorumu bulunmuyor.</p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-2"
                  >
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-light-on-surface">{rev.authorName}</span>
                      <span className="text-accent flex gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className="w-3.5 h-3.5"
                            fill={i < rev.rating ? 'currentColor' : 'none'}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="text-light-on-surface text-sm">{rev.comment}</p>
                  </div>
                ))
              )}

              <form
                onSubmit={handleSubmitReview}
                className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low p-5 flex flex-col gap-3"
              >
                <h3 className="font-title text-sm font-semibold text-light-on-surface">
                  Değerlendirme Yaz
                </h3>
                {!user && (
                  <p className="text-xs">
                    Yorum bırakmak için{' '}
                    <Link to="/hesabim" className="text-light-primary underline">
                      giriş yapmanız
                    </Link>{' '}
                    gerekir.
                  </p>
                )}
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="text-accent cursor-pointer"
                      aria-label={`${star} yıldız`}
                    >
                      <Star className="w-5 h-5" fill={star <= rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Ürün hakkındaki deneyiminizi paylaşın..."
                  className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-3 text-sm focus:outline-none focus:border-light-primary"
                />
                <button
                  type="submit"
                  disabled={submittingRev}
                  className="w-fit px-5 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium cursor-pointer disabled:opacity-60"
                >
                  {submittingRev ? 'Gönderiliyor...' : 'Yorumu Gönder'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
