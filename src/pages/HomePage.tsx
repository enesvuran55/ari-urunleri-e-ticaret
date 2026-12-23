import { FormEvent, useEffect, useState } from 'react';
import {
  FileCheck2,
  HeadphonesIcon,
  Lock,
  PackageCheck,
  Search,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { fetchApprovedReviews, subscribeNewsletter } from '../services/firestoreService';
import { CATEGORIES, HERO_IMAGE_URL, STORY_IMAGE_URL } from '../services/seedData';
import { Review } from '../types';
import { updateDocumentMeta } from '../utils/format';

export function HomePage() {
  const { products, labReports, regions, settings, setActiveLabReport, showToast } = useStore();
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [email, setEmail] = useState('');
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  useEffect(() => {
    updateDocumentMeta(
      'Kovan & Öz — Doğal Ham Bal ve Arı Ürünleri',
      settings.heroSubtitle,
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Kovan & Öz',
        description: settings.heroSubtitle,
        url: window.location.origin,
      }
    );
    fetchApprovedReviews(6).then(setReviews);
  }, [settings.heroSubtitle]);

  const featuredProducts = products.filter((p) => p.featured).slice(0, 8);
  const showcaseList = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 8);
  const spotlightReport = labReports[0];

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    navigate(q ? `/urunler?q=${encodeURIComponent(q)}` : '/urunler');
  };

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterMsg('Lütfen geçerli bir e-posta adresi giriniz.');
      return;
    }
    if (!kvkkAccepted) {
      setNewsletterMsg('Devam etmek için KVKK aydınlatma metnini onaylamanız gerekir.');
      return;
    }
    setSubmittingNews(true);
    try {
      await subscribeNewsletter(trimmed, true);
      setEmail('');
      setKvkkAccepted(false);
      setNewsletterMsg('Aboneliğiniz başarıyla kaydedildi.');
      showToast('Bülten aboneliğiniz tamamlandı');
    } catch {
      setNewsletterMsg('Kayıt sırasında bir sorun oluştu. Lütfen tekrar deneyin.');
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div className="flex flex-col">
      {/* HERO */}
      <section className="relative bg-light-primary text-light-on-primary overflow-hidden border-b border-light-outline-variant">
        <SafeImage
          src={HERO_IMAGE_URL}
          alt="Doğal petekten süzülen ham Anadolu balı"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-light-primary/80 via-light-primary/78 to-light-primary/85"
        />

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-16 sm:py-20 lg:py-24">
          <div className="max-w-4xl mx-auto flex flex-col items-center text-center gap-6">
            <div className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-label font-medium text-light-on-primary-container">
              <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="text-light-on-primary/95">
                Parti bazlı şeffaf analiz belgeleri · Anadolu’dan doğrudan sofranıza
              </span>
            </div>

            <h1 className="font-headline text-[32px] leading-[38px] sm:text-[44px] sm:leading-[50px] lg:text-[48px] lg:leading-[54px] font-semibold tracking-[-0.02em] text-light-on-primary text-balance max-w-3xl">
              {settings.heroTitle}
            </h1>

            <p className="font-body text-[15px] sm:text-base leading-[26px] text-light-on-primary/90 max-w-[62ch] text-pretty">
              {settings.heroSubtitle}
            </p>

            <form
              onSubmit={handleHeroSearch}
              role="search"
              className="w-full max-w-xl mx-auto flex items-stretch rounded-[4px] border border-light-outline-variant/80 bg-light-surface-container-lowest overflow-hidden focus-within:border-accent"
            >
              <input
                type="search"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                aria-label="Ürün, yöre veya parti numarası ara"
                placeholder="Ürün, yöre veya parti no ara (ör. Longoz, AR-2026)..."
                className="flex-1 border-0 bg-transparent px-4 py-3.5 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/80 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 bg-light-secondary text-light-on-secondary font-label text-sm font-medium hover:bg-light-secondary-container hover:text-light-on-secondary-container transition-colors whitespace-nowrap cursor-pointer"
              >
                <Search className="w-4 h-4" strokeWidth={2} />
                <span>Ara</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                to="/urunler"
                className="px-6 py-3 rounded-[4px] bg-light-surface-container-lowest text-light-primary font-label text-sm font-medium hover:bg-light-surface-container transition-colors whitespace-nowrap"
              >
                Ürünleri Keşfet
              </Link>
              <Link
                to="/hikayemiz"
                className="px-6 py-3 rounded-[4px] border border-light-on-primary/40 text-light-on-primary font-label text-sm font-medium hover:bg-light-primary-container transition-colors whitespace-nowrap"
              >
                Hasat Hikâyemizi Oku
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* KATEGORİLER */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-14 sm:py-16 border-b border-light-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <h2 className="font-headline text-[28px] sm:text-[34px] font-semibold text-light-on-surface">
              Ürün Kategorileri
            </h2>
            <p className="font-body text-sm text-light-on-surface-variant mt-1">
              Her biri farklı hasat mevsimi ve yöreden gelen altı doğal kovan kategorisi.
            </p>
          </div>
          <Link
            to="/urunler"
            className="font-label text-sm font-medium text-light-primary hover:underline underline-offset-4 whitespace-nowrap"
          >
            Tüm ürünleri gör
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              to={`/kategori/${cat.id}`}
              className="group rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden flex flex-col transition-colors hover:border-light-primary"
            >
              <div className="aspect-[16/10] bg-light-surface-container-low overflow-hidden border-b border-light-outline-variant">
                <SafeImage
                  src={cat.imageUrl}
                  alt={cat.imageAlt}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-4 flex flex-col gap-1">
                <h3 className="font-title text-base font-semibold text-light-on-surface group-hover:text-light-primary transition-colors">
                  {cat.label}
                </h3>
                <p className="font-body text-xs sm:text-[13px] text-light-on-surface-variant">
                  {cat.shortDesc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ÖNE ÇIKAN ÜRÜNLER */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-14 sm:py-16 border-b border-light-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <h2 className="font-headline text-[28px] sm:text-[34px] font-semibold text-light-on-surface">
              Öne Çıkan Hasatlar
            </h2>
            <p className="font-body text-sm text-light-on-surface-variant mt-1">
              Mevsiminde süzülen, net miktarı ve parti kodu belirtilmiş seçkimiz.
            </p>
          </div>
          <Link
            to="/urunler"
            className="font-label text-sm font-medium text-light-primary hover:underline underline-offset-4 whitespace-nowrap"
          >
            Mağazaya git ({products.length})
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {showcaseList.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* LABORATUVAR ŞEFFAFLIĞI */}
      <section className="bg-light-surface-container-low border-b border-light-outline-variant">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-14 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <span className="inline-flex items-center gap-1.5 font-label text-xs font-medium text-light-primary">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                Laboratuvar Şeffaflığı
              </span>
              <h2 className="font-headline text-[28px] sm:text-[36px] leading-[1.18] font-semibold text-light-on-surface text-balance">
                Her Hasatta Şeffaflık, Her Kavanozda Güven.
              </h2>
              <p className="font-body text-sm sm:text-[15px] leading-[25px] text-light-on-surface-variant">
                Her kavanozun üzerinde yer alan parti numarasıyla ilgili laboratuvar kayıtlarına
                ulaşabilirsiniz. Yönetim panelinden yüklenen doğrulanmış PDF raporları burada
                şeffaf biçimde yayınlanır.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {spotlightReport && (
                  <button
                    type="button"
                    onClick={() => setActiveLabReport(spotlightReport)}
                    className="px-5 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary font-label text-sm font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
                  >
                    Örnek Raporu İncele
                  </button>
                )}
                <Link
                  to="/analiz-raporlari"
                  className="px-5 py-2.5 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-sm font-medium hover:bg-light-surface-container transition-colors"
                >
                  Tüm Analiz Kayıtları
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              {spotlightReport && (
                <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
                    <div>
                      <h3 className="font-title text-base font-semibold text-light-on-surface">
                        Parti Analiz Parametreleri
                      </h3>
                      <p className="text-xs text-light-on-surface-variant mt-0.5">
                        {spotlightReport.laboratory} · {spotlightReport.analysisDate}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-medium text-light-secondary tabular-nums">
                      Parti: {spotlightReport.batchCode}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    <div>
                      <span className="block text-xs text-light-on-surface-variant">HMF</span>
                      <span className="font-mono text-xs sm:text-[13px] font-medium text-light-on-surface tabular-nums">
                        {spotlightReport.hmf || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-light-on-surface-variant">Diastaz</span>
                      <span className="font-mono text-xs sm:text-[13px] font-medium text-light-on-surface tabular-nums">
                        {spotlightReport.diastase || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-light-on-surface-variant">Prolin</span>
                      <span className="font-mono text-xs sm:text-[13px] font-medium text-light-on-surface tabular-nums">
                        {spotlightReport.proline || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-light-on-surface-variant">Nem Oranı</span>
                      <span className="font-mono text-xs sm:text-[13px] font-medium text-light-on-surface tabular-nums">
                        {spotlightReport.moisture || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-light-on-surface-variant">Delta C13</span>
                      <span className="font-mono text-xs sm:text-[13px] font-medium text-light-on-surface tabular-nums">
                        {spotlightReport.deltaC13 || '—'}
                      </span>
                    </div>
                  </div>

                  {spotlightReport.isDemoSample && (
                    <p className="text-[11px] text-light-secondary border-t border-light-outline-variant/60 pt-3">
                      Not: Yukarıdaki değerler şablon gösterimi içindir; gerçek analiz belgesi
                      olarak sunulmamaktadır. Doğrulanmış raporlar yönetim panelinden eklenir.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* YÖRESEL HASATLAR */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-14 sm:py-16 border-b border-light-outline-variant">
        <div className="mb-8">
          <h2 className="font-headline text-[28px] sm:text-[34px] font-semibold text-light-on-surface">
            Yöresel Hasatlar
          </h2>
          <p className="font-body text-sm text-light-on-surface-variant mt-1">
            Türkiye’nin farklı rakım ve bitki örtüsüne sahip arıcılık bölgelerini keşfedin.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {regions.map((region) => (
            <article
              key={region.id}
              className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-light-surface-container-low border-b border-light-outline-variant overflow-hidden">
                <SafeImage
                  src={region.imageUrl}
                  alt={region.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex flex-col gap-2 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs text-light-secondary font-medium">
                  <span className="truncate">{region.productType}</span>
                  <span className="font-mono text-[11px] tabular-nums shrink-0">
                    {region.altitude}
                  </span>
                </div>
                <h3 className="font-title text-base font-semibold text-light-on-surface">
                  {region.name}
                </h3>
                <p className="font-body text-xs sm:text-[13px] leading-[20px] text-light-on-surface-variant flex-1">
                  {region.story}
                </p>
                <div className="pt-2 border-t border-light-outline-variant/60 text-xs text-light-on-surface-variant flex flex-wrap justify-between gap-2">
                  <span>{region.flora}</span>
                  <span className="font-medium text-light-on-surface">{region.harvestPeriod}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* MARKA HİKÂYESİ */}
      <section className="bg-light-surface-container-low border-b border-light-outline-variant">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-14 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 flex flex-col gap-5">
            <h2 className="font-headline text-[28px] sm:text-[36px] leading-[1.18] font-semibold text-light-on-surface text-balance">
              {settings.storyTitle}
            </h2>
            <p className="font-body text-sm sm:text-base leading-[26px] text-light-on-surface-variant">
              {settings.storyBody}
            </p>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-light-outline-variant">
              <div>
                <span className="block font-headline text-2xl font-semibold text-light-primary tabular-nums">
                  34 °C
                </span>
                <span className="text-xs text-light-on-surface-variant">Kovan içi doğal ısı</span>
              </div>
              <div>
                <span className="block font-headline text-2xl font-semibold text-light-primary tabular-nums">
                  6 Bölge
                </span>
                <span className="text-xs text-light-on-surface-variant">Anadolu hasat hattı</span>
              </div>
              <div>
                <span className="block font-headline text-2xl font-semibold text-light-primary tabular-nums">
                  Cam
                </span>
                <span className="text-xs text-light-on-surface-variant">Güvenli dolum ve kargo</span>
              </div>
            </div>
            <div>
              <Link
                to="/hikayemiz"
                className="inline-flex px-5 py-2.5 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest font-label text-sm font-medium text-light-on-surface hover:border-light-primary transition-colors"
              >
                Üretim Anlayışımızı İncele
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[4px] border border-light-outline-variant overflow-hidden bg-light-surface-container-lowest">
              <SafeImage
                src={STORY_IMAGE_URL}
                alt="Yaylada kovan kontrolü yapan arıcı"
                className="w-full aspect-[16/10] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* GÜVEN UNSURLARI */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-12 border-b border-light-outline-variant">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {[
            { icon: FileCheck2, title: 'Şeffaf Ürün Bilgileri', desc: 'Net miktar, yöre ve dönem' },
            { icon: ShieldCheck, title: 'Parti Bazlı Belgeler', desc: 'Erişilebilir rapor yapısı' },
            { icon: Lock, title: 'Güvenli Altyapı', desc: 'Doğrulanmış sipariş akışı' },
            { icon: PackageCheck, title: 'Özenli Paketleme', desc: 'Kırılmaya dayanıklı kutu' },
            { icon: Truck, title: 'Sipariş Takibi', desc: 'Hesaptan anlık durum' },
            { icon: HeadphonesIcon, title: 'Müşteri Desteği', desc: 'E-posta ile doğrudan yanıt' },
          ].map((item) => (
            <div key={item.title} className="flex flex-col gap-2">
              <item.icon className="w-5 h-5 text-light-primary" strokeWidth={1.75} />
              <h3 className="font-title text-sm font-semibold text-light-on-surface">{item.title}</h3>
              <p className="font-body text-xs text-light-on-surface-variant">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MÜŞTERİ YORUMLARI */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-14 sm:py-16 border-b border-light-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
          <div>
            <h2 className="font-headline text-[28px] sm:text-[32px] font-semibold text-light-on-surface">
              Müşteri Yorumları
            </h2>
            <p className="font-body text-sm text-light-on-surface-variant mt-1">
              Yalnızca onaylanmış gerçek müşteri değerlendirmeleri yayınlanır.
            </p>
          </div>
        </div>

        {reviews.length === 0 ? (
          <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low px-6 py-10 text-center flex flex-col items-center gap-2">
            <p className="font-title text-base font-semibold text-light-on-surface">
              Henüz yayınlanmış müşteri yorumu bulunmuyor
            </p>
            <p className="font-body text-sm text-light-on-surface-variant max-w-md">
              Sahte değerlendirme kullanmıyoruz. Ürünlerimizi deneyimledikten sonra ilgili ürün
              sayfasından ilk yorumunuzu paylaşabilirsiniz.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-accent" aria-label={`${rev.rating} yıldız`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3.5 h-3.5"
                        fill={i < rev.rating ? 'currentColor' : 'none'}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-light-on-surface-variant tabular-nums">
                    {rev.createdAt?.slice(0, 10)}
                  </span>
                </div>
                <p className="font-body text-sm leading-[22px] text-light-on-surface flex-1">
                  &ldquo;{rev.comment}&rdquo;
                </p>
                <div className="text-xs text-light-on-surface-variant border-t border-light-outline-variant/60 pt-2.5 flex justify-between gap-2">
                  <span className="font-medium text-light-on-surface">{rev.authorName}</span>
                  <span className="truncate">{rev.productName || ''}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* BÜLTEN KAYDI */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-14 sm:py-16">
        <div className="max-w-2xl mx-auto text-center flex flex-col items-center gap-4">
          <h2 className="font-headline text-[26px] sm:text-[32px] font-semibold text-light-on-surface">
            Doğadan Gelen Yeniliklerden Haberdar Olun.
          </h2>
          <p className="font-body text-sm text-light-on-surface-variant">
            Yeni hasat dönemleri ve stok duyuruları için e-posta listemize katılabilirsiniz.
          </p>

          <form onSubmit={handleNewsletter} className="w-full flex flex-col gap-3 mt-1">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="E-posta adresiniz"
                className="flex-1 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest px-4 py-3 text-sm focus:outline-none focus:border-light-primary"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="px-6 py-3 rounded-[4px] bg-light-primary text-light-on-primary font-label text-sm font-medium hover:bg-light-primary-container disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {submittingNews ? 'Kaydediliyor...' : 'Abone Ol'}
              </button>
            </div>
            <label className="inline-flex items-center justify-center gap-2 text-xs text-light-on-surface-variant cursor-pointer">
              <input
                type="checkbox"
                checked={kvkkAccepted}
                onChange={(e) => setKvkkAccepted(e.target.checked)}
                className="accent-[#033621]"
              />
              <span>
                <Link to="/kvkk" className="underline underline-offset-2 text-light-primary">
                  KVKK Aydınlatma Metni
                </Link>
                ’ni okudum ve kabul ediyorum.
              </span>
            </label>
            {newsletterMsg && (
              <p className="text-xs font-medium text-light-primary">{newsletterMsg}</p>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
