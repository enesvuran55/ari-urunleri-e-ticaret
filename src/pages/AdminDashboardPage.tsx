import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Database,
  FileCheck2,
  Hexagon,
  LayoutDashboard,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  approveReview,
  fetchAllOrders,
  fetchAllReviews,
  fetchCoupons,
  fetchLabReports,
  fetchProducts,
  removeCoupon,
  removeLabReport,
  removeProduct,
  removeReview,
  saveCoupon,
  saveLabReport,
  saveProduct,
  saveStorefrontSettings,
  seedCatalogToFirestore,
  updateOrderAdmin,
  uploadAssetToStorage,
} from '../services/firestoreService';
import {
  Coupon,
  LabReport,
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
  Review,
  StorefrontSettings,
} from '../types';
import {
  CATEGORY_LABELS,
  formatCurrencyTRY,
  ORDER_STATUS_LABELS,
  slugifyId,
  updateDocumentMeta,
} from '../utils/format';

type AdminTab =
  | 'overview'
  | 'products'
  | 'labs'
  | 'orders'
  | 'coupons'
  | 'reviews'
  | 'content';

const EMPTY_PRODUCT: Product = {
  id: '',
  name: '',
  category: 'ham-bal',
  description: '',
  price: 0,
  netWeight: '450 g',
  stock: 20,
  sku: 'KO-YEN-001',
  region: '',
  altitude: '',
  harvestYear: 2026,
  batchCode: '',
  imageUrl: '/src/assets/images/featured_oak_honey_jar_1797947338888.jpg',
  published: true,
  featured: false,
};

const EMPTY_REPORT: LabReport = {
  id: '',
  productId: '',
  batchCode: '',
  laboratory: '',
  accreditationCode: '',
  analysisDate: '',
  hmf: '',
  diastase: '',
  proline: '',
  moisture: '',
  deltaC13: '',
  pdfUrl: '',
  summaryNote: '',
  verified: true,
  isDemoSample: false,
};

export function AdminDashboardPage() {
  const { user, authReady, isAdmin, signInWithGoogle, signOut } = useAuth();
  const { settings, refreshCatalog, showToast } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [reports, setReports] = useState<LabReport[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settingsDraft, setSettingsDraft] = useState<StorefrontSettings>(settings);
  const [productDraft, setProductDraft] = useState<Product>(EMPTY_PRODUCT);
  const [reportDraft, setReportDraft] = useState<LabReport>(EMPTY_REPORT);
  const [couponDraft, setCouponDraft] = useState<Coupon>({
    id: '',
    code: '',
    discountType: 'percent',
    value: 10,
    minCartAmount: 500,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    active: true,
  });
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, OrderStatus>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    updateDocumentMeta('Yönetim Paneli | Kovan & Öz', 'Kovan & Öz e-ticaret yönetim paneli.');
  }, []);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [p, r, o, c, rv] = await Promise.all([
        fetchProducts(true),
        fetchLabReports(true),
        fetchAllOrders(),
        fetchCoupons(),
        fetchAllReviews(),
      ]);
      setProducts(p);
      setReports(r);
      setOrders(o);
      setCoupons(c);
      setReviews(rv);
    } catch {
      showToast('Bazı veriler yüklenemedi. Lütfen tekrar deneyin.', 'info');
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin, loadAll]);

  const kpis = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const month = today.slice(0, 7);
    const activeOrders = orders.filter((o) => o.status !== 'iptal_edildi' && o.status !== 'iade_edildi');
    const totalSales = activeOrders.reduce((s, o) => s + o.total, 0);
    const dailySales = activeOrders
      .filter((o) => o.createdAt?.startsWith(today))
      .reduce((s, o) => s + o.total, 0);
    const monthlySales = activeOrders
      .filter((o) => o.createdAt?.startsWith(month))
      .reduce((s, o) => s + o.total, 0);
    const pendingOrders = orders.filter((o) =>
      ['yeni_siparis', 'odeme_bekleniyor', 'hazirlaniyor'].includes(o.status)
    ).length;
    const completedOrders = orders.filter((o) => o.status === 'teslim_edildi').length;
    const lowStock = products.filter((p) => p.stock <= 15).length;
    return { totalSales, dailySales, monthlySales, pendingOrders, completedOrders, lowStock };
  }, [orders, products]);

  const stockChartData = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      const label = CATEGORY_LABELS[p.category];
      map[label] = (map[label] || 0) + p.stock;
    });
    return Object.entries(map).map(([name, stok]) => ({ name, stok }));
  }, [products]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center text-sm text-light-on-surface-variant">
        Yükleniyor...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-8 text-center flex flex-col gap-4">
          <Hexagon className="w-8 h-8 text-light-primary mx-auto" strokeWidth={1.75} />
          <h1 className="font-headline text-2xl font-semibold text-light-on-surface">
            Yönetici Yetkisi Gerekli
          </h1>
          <p className="font-body text-sm text-light-on-surface-variant">
            {user
              ? `${user.email} hesabı yönetici listesinde bulunmuyor. Lütfen yetkili yönetici hesabıyla giriş yapın.`
              : 'Kovan & Öz yönetim paneline yalnızca yetkilendirilmiş yönetici hesabı erişebilir.'}
          </p>
          <div className="flex flex-col gap-2 pt-2">
            {!user ? (
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="w-full py-2.5 rounded-[4px] bg-light-primary text-light-on-primary font-label text-sm font-medium cursor-pointer"
              >
                Google ile Yönetici Girişi
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signOut()}
                className="w-full py-2.5 rounded-[4px] border border-light-outline-variant font-label text-sm font-medium cursor-pointer"
              >
                Farklı Hesapla Giriş Yap
              </button>
            )}
            <Link to="/" className="text-xs text-light-primary hover:underline pt-1">
              Mağazaya dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSeed = async () => {
    setBusy(true);
    try {
      await seedCatalogToFirestore();
      await Promise.all([loadAll(), refreshCatalog()]);
      showToast('Örnek katalog ve ayarlar Firestore veritabanına yüklendi');
    } catch {
      showToast('Veri yükleme başarısız oldu.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveProduct({
        ...productDraft,
        id: productDraft.id || slugifyId(productDraft.name),
      });
      setProductDraft(EMPTY_PRODUCT);
      await Promise.all([loadAll(), refreshCatalog()]);
      showToast('Ürün kaydedildi');
    } finally {
      setBusy(false);
    }
  };

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadAssetToStorage(file, 'products');
      setProductDraft((prev) => ({ ...prev, imageUrl: url }));
      showToast('Ürün görseli yüklendi');
    } catch {
      showToast('Storage yüklemesi başarısız. Görsel URL alanı kullanılabilir.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handlePdfUpload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadAssetToStorage(file, 'reports');
      setReportDraft((prev) => ({ ...prev, pdfUrl: url }));
      showToast('PDF analiz raporu yüklendi');
    } catch {
      showToast('PDF yüklemesi başarısız. Dış PDF URL alanı kullanılabilir.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveReport = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveLabReport({
        ...reportDraft,
        id: reportDraft.id || `rep-${slugifyId(reportDraft.batchCode)}`,
      });
      setReportDraft(EMPTY_REPORT);
      await Promise.all([loadAll(), refreshCatalog()]);
      showToast('Laboratuvar raporu kaydedildi');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateOrder = async (order: OrderRecord) => {
    const status = statusDrafts[order.id] || order.status;
    const tracking = trackingDrafts[order.id] ?? (order.trackingNumber || '');
    await updateOrderAdmin(order, status, tracking);
    await loadAll();
    showToast(`Sipariş #${order.orderNumber} güncellendi`);
  };

  const handleSaveCoupon = async (e: FormEvent) => {
    e.preventDefault();
    await saveCoupon(couponDraft);
    setCouponDraft({
      id: '',
      code: '',
      discountType: 'percent',
      value: 10,
      minCartAmount: 500,
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      active: true,
    });
    await loadAll();
    showToast('Kupon kaydedildi');
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    await saveStorefrontSettings(settingsDraft);
    await refreshCatalog();
    showToast('Site içerikleri güncellendi');
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard },
    { id: 'products', label: 'Ürün Yönetimi', icon: Package },
    { id: 'labs', label: 'Laboratuvar Raporları', icon: FileCheck2 },
    { id: 'orders', label: 'Sipariş Yönetimi', icon: ShoppingBag },
    { id: 'coupons', label: 'Kampanya & Kupon', icon: Tag },
    { id: 'reviews', label: 'Yorum Moderasyonu', icon: MessageSquare },
    { id: 'content', label: 'İçerik Yönetimi', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-light-primary text-light-on-primary flex flex-col">
        <div className="px-5 py-5 border-b border-light-primary-container flex items-center justify-between lg:block">
          <Link to="/" className="inline-flex items-center gap-2 text-light-on-primary">
            <Hexagon className="w-5 h-5" />
            <span className="font-headline text-xl font-semibold">Kovan &amp; Öz</span>
          </Link>
          <p className="text-[11px] text-light-on-primary-container mt-1 hidden lg:block">
            Yönetim Paneli
          </p>
        </div>

        <nav className="flex lg:flex-col overflow-x-auto p-2 gap-1 flex-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2.5 px-3 py-2.5 rounded-[4px] text-xs sm:text-sm font-label whitespace-nowrap transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-light-primary-container text-light-on-primary font-medium'
                  : 'text-light-on-primary/80 hover:bg-light-primary-container/60'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-light-primary-container hidden lg:flex flex-col gap-2 text-xs">
          <span className="truncate text-light-on-primary-container">{user.email}</span>
          <Link to="/" className="text-light-on-primary hover:underline">
            Mağazaya dön
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 overflow-x-hidden flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-4">
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold">
            {navItems.find((n) => n.id === tab)?.label}
          </h1>

          <button
            type="button"
            disabled={busy}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest text-xs font-label font-medium hover:border-light-primary cursor-pointer disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5 text-light-primary" />
            <span>Örnek Katalog Verilerini Firestore’a Yükle</span>
          </button>
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Toplam Satış', value: formatCurrencyTRY(kpis.totalSales) },
                { label: 'Günlük / Aylık Satış', value: `${formatCurrencyTRY(kpis.dailySales)} / ${formatCurrencyTRY(kpis.monthlySales)}` },
                { label: 'Sipariş (Bekleyen / Teslim)', value: `${orders.length} (${kpis.pendingOrders} / ${kpis.completedOrders})` },
                { label: 'Ürün / Stok Uyarısı', value: `${products.length} (${kpis.lowStock} düşük)` },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4">
                  <span className="text-xs text-light-on-surface-variant block">{kpi.label}</span>
                  <span className="font-title text-lg font-semibold tabular-nums text-light-on-surface mt-1 block">
                    {kpi.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5">
                <h2 className="font-title text-sm font-semibold mb-4 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-light-primary" />
                  Kategoriye Göre Stok Dağılımı
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stockChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E2DD" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="stok" fill="#033621" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
                <h2 className="font-title text-sm font-semibold">Son Siparişler</h2>
                {orders.length === 0 ? (
                  <p className="text-xs text-light-on-surface-variant">Henüz sipariş bulunmuyor.</p>
                ) : (
                  orders.slice(0, 6).map((o) => (
                    <div key={o.id} className="flex justify-between items-center text-xs border-b border-light-outline-variant/60 pb-2">
                      <div>
                        <span className="font-mono font-medium text-light-secondary">#{o.orderNumber}</span>
                        <span className="block text-light-on-surface-variant">{o.customerName}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-medium tabular-nums block">{formatCurrencyTRY(o.total)}</span>
                        <span className="text-light-primary">{ORDER_STATUS_LABELS[o.status]}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {tab === 'products' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSaveProduct} className="xl:col-span-5 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
              <h2 className="font-title text-sm font-semibold">
                {productDraft.id ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}
              </h2>
              <input required value={productDraft.name} onChange={(e) => setProductDraft({ ...productDraft, name: e.target.value })} placeholder="Ürün Adı *" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <select value={productDraft.category} onChange={(e) => setProductDraft({ ...productDraft, category: e.target.value as ProductCategory })} className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm">
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <input required value={productDraft.netWeight} onChange={(e) => setProductDraft({ ...productDraft, netWeight: e.target.value })} placeholder="Gramaj (450 g)" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input required type="number" min={0} value={productDraft.price} onChange={(e) => setProductDraft({ ...productDraft, price: Number(e.target.value) })} placeholder="Fiyat" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input type="number" min={0} value={productDraft.compareAtPrice || ''} onChange={(e) => setProductDraft({ ...productDraft, compareAtPrice: e.target.value ? Number(e.target.value) : undefined })} placeholder="Eski Fiyat" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input required type="number" min={0} value={productDraft.stock} onChange={(e) => setProductDraft({ ...productDraft, stock: Number(e.target.value) })} placeholder="Stok" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input required value={productDraft.sku} onChange={(e) => setProductDraft({ ...productDraft, sku: e.target.value })} placeholder="SKU" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm font-mono" />
                <input required value={productDraft.region} onChange={(e) => setProductDraft({ ...productDraft, region: e.target.value })} placeholder="Üretim Bölgesi" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input value={productDraft.altitude || ''} onChange={(e) => setProductDraft({ ...productDraft, altitude: e.target.value })} placeholder="Rakım" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input required type="number" value={productDraft.harvestYear} onChange={(e) => setProductDraft({ ...productDraft, harvestYear: Number(e.target.value) })} placeholder="Hasat Yılı" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input required value={productDraft.batchCode} onChange={(e) => setProductDraft({ ...productDraft, batchCode: e.target.value })} placeholder="Parti Kodu" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm font-mono" />
              </div>
              <textarea rows={2} value={productDraft.description} onChange={(e) => setProductDraft({ ...productDraft, description: e.target.value })} placeholder="Ürün açıklaması" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm resize-none" />
              <div className="flex gap-2">
                <input required value={productDraft.imageUrl} onChange={(e) => setProductDraft({ ...productDraft, imageUrl: e.target.value })} placeholder="Görsel URL" className="flex-1 rounded-[4px] border border-light-outline-variant px-3 py-2 text-xs" />
                <label className="px-3 py-2 rounded-[4px] border border-light-outline-variant text-xs font-label inline-flex items-center gap-1 cursor-pointer hover:bg-light-surface-container shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Yükle</span>
                  <input type="file" accept="image/*" hidden onChange={(e) => handleImageUpload(e.target.files?.[0])} />
                </label>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={productDraft.published} onChange={(e) => setProductDraft({ ...productDraft, published: e.target.checked })} className="accent-[#033621]" />
                  <span>Yayında</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={Boolean(productDraft.featured)} onChange={(e) => setProductDraft({ ...productDraft, featured: e.target.checked })} className="accent-[#033621]" />
                  <span>Öne Çıkar</span>
                </label>
              </div>
              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={busy} className="px-5 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium cursor-pointer">
                  Kaydet
                </button>
                {productDraft.id && (
                  <button type="button" onClick={() => setProductDraft(EMPTY_PRODUCT)} className="px-4 py-2 rounded-[4px] border border-light-outline-variant text-sm cursor-pointer">
                    Vazgeç
                  </button>
                )}
              </div>
            </form>

            <div className="xl:col-span-7 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="py-2.5 px-3">Ürün</th>
                    <th className="py-2.5 px-3">Fiyat</th>
                    <th className="py-2.5 px-3">Stok</th>
                    <th className="py-2.5 px-3">Durum</th>
                    <th className="py-2.5 px-3 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/60">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-3">
                        <span className="font-medium block">{p.name}</span>
                        <span className="text-[11px] font-mono text-light-on-surface-variant">{p.batchCode}</span>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">{formatCurrencyTRY(p.price)}</td>
                      <td className="py-2.5 px-3 tabular-nums">{p.stock}</td>
                      <td className="py-2.5 px-3 text-xs">{p.published ? 'Yayında' : 'Taslak'}</td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-2">
                        <button type="button" onClick={() => setProductDraft(p)} className="text-light-primary hover:underline cursor-pointer">
                          Düzenle
                        </button>
                        <button type="button" onClick={async () => { await removeProduct(p.id); await loadAll(); }} className="text-light-error hover:underline cursor-pointer">
                          Sil
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* LAB REPORTS */}
        {tab === 'labs' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSaveReport} className="xl:col-span-5 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
              <h2 className="font-title text-sm font-semibold">Analiz Raporu Ekle / Düzenle</h2>
              <select required value={reportDraft.productId} onChange={(e) => setReportDraft({ ...reportDraft, productId: e.target.value })} className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm">
                <option value="">Ürün Seçiniz *</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.batchCode})</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input required value={reportDraft.batchCode} onChange={(e) => setReportDraft({ ...reportDraft, batchCode: e.target.value })} placeholder="Parti Kodu *" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm font-mono" />
                <input required value={reportDraft.analysisDate} onChange={(e) => setReportDraft({ ...reportDraft, analysisDate: e.target.value })} placeholder="Analiz Tarihi *" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input required value={reportDraft.laboratory} onChange={(e) => setReportDraft({ ...reportDraft, laboratory: e.target.value })} placeholder="Laboratuvar Adı *" className="col-span-2 rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input value={reportDraft.accreditationCode || ''} onChange={(e) => setReportDraft({ ...reportDraft, accreditationCode: e.target.value })} placeholder="Akreditasyon Kodu" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input value={reportDraft.hmf || ''} onChange={(e) => setReportDraft({ ...reportDraft, hmf: e.target.value })} placeholder="HMF" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input value={reportDraft.diastase || ''} onChange={(e) => setReportDraft({ ...reportDraft, diastase: e.target.value })} placeholder="Diastaz" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input value={reportDraft.proline || ''} onChange={(e) => setReportDraft({ ...reportDraft, proline: e.target.value })} placeholder="Prolin" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input value={reportDraft.moisture || ''} onChange={(e) => setReportDraft({ ...reportDraft, moisture: e.target.value })} placeholder="Nem Oranı" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input value={reportDraft.deltaC13 || ''} onChange={(e) => setReportDraft({ ...reportDraft, deltaC13: e.target.value })} placeholder="Delta C13" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-2">
                <input value={reportDraft.pdfUrl || ''} onChange={(e) => setReportDraft({ ...reportDraft, pdfUrl: e.target.value })} placeholder="PDF Rapor URL" className="flex-1 rounded-[4px] border border-light-outline-variant px-3 py-2 text-xs" />
                <label className="px-3 py-2 rounded-[4px] border border-light-outline-variant text-xs font-label inline-flex items-center gap-1 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>PDF Yükle</span>
                  <input type="file" accept="application/pdf" hidden onChange={(e) => handlePdfUpload(e.target.files?.[0])} />
                </label>
              </div>
              <div className="flex gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={reportDraft.verified} onChange={(e) => setReportDraft({ ...reportDraft, verified: e.target.checked })} className="accent-[#033621]" />
                  <span>Doğrulandı / Yayında</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={Boolean(reportDraft.isDemoSample)} onChange={(e) => setReportDraft({ ...reportDraft, isDemoSample: e.target.checked })} className="accent-[#033621]" />
                  <span>Örnek Gösterim</span>
                </label>
              </div>
              <button type="submit" disabled={busy} className="w-fit px-5 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium cursor-pointer">
                Raporu Kaydet
              </button>
            </form>

            <div className="xl:col-span-7 flex flex-col gap-3">
              {reports.map((rep) => (
                <div key={rep.id} className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-wrap justify-between gap-3 items-center">
                  <div>
                    <span className="font-mono text-xs text-light-secondary">{rep.batchCode}</span>
                    <h3 className="font-title text-sm font-semibold">{rep.laboratory}</h3>
                    <p className="text-xs text-light-on-surface-variant">{rep.analysisDate} · {rep.verified ? 'Yayında' : 'Bekliyor'}</p>
                  </div>
                  <div className="flex gap-3 text-xs">
                    <button type="button" onClick={() => setReportDraft(rep)} className="text-light-primary hover:underline cursor-pointer">Düzenle</button>
                    <button type="button" onClick={async () => { await removeLabReport(rep.id); await loadAll(); }} className="text-light-error hover:underline cursor-pointer">Sil</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="py-2.5 px-3">Sipariş</th>
                  <th className="py-2.5 px-3">Müşteri</th>
                  <th className="py-2.5 px-3">Tutar</th>
                  <th className="py-2.5 px-3">Durum</th>
                  <th className="py-2.5 px-3">Kargo Takip No</th>
                  <th className="py-2.5 px-3 text-right">Kaydet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 px-3 font-mono text-light-secondary whitespace-nowrap">#{o.orderNumber}</td>
                    <td className="py-2.5 px-3">
                      <span className="block font-medium">{o.customerName}</span>
                      <span className="text-[11px] text-light-on-surface-variant">{o.city} · {o.phone}</span>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">{formatCurrencyTRY(o.total)}</td>
                    <td className="py-2.5 px-3">
                      <select
                        value={statusDrafts[o.id] || o.status}
                        onChange={(e) => setStatusDrafts({ ...statusDrafts, [o.id]: e.target.value as OrderStatus })}
                        className="rounded-[4px] border border-light-outline-variant px-2 py-1 text-xs"
                      >
                        {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        value={trackingDrafts[o.id] ?? (o.trackingNumber || '')}
                        onChange={(e) => setTrackingDrafts({ ...trackingDrafts, [o.id]: e.target.value })}
                        placeholder="Takip kodu"
                        className="rounded-[4px] border border-light-outline-variant px-2 py-1 text-xs font-mono w-32"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button type="button" onClick={() => handleUpdateOrder(o)} className="px-3 py-1 rounded-[4px] bg-light-primary text-light-on-primary text-xs cursor-pointer">
                        Güncelle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* COUPONS */}
        {tab === 'coupons' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSaveCoupon} className="lg:col-span-5 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
              <h2 className="font-title text-sm font-semibold">Yeni Kampanya Kodu</h2>
              <input required value={couponDraft.code} onChange={(e) => setCouponDraft({ ...couponDraft, code: e.target.value.toUpperCase() })} placeholder="KOD (Ör. KOVAN15)" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm font-mono uppercase" />
              <div className="grid grid-cols-2 gap-3">
                <select value={couponDraft.discountType} onChange={(e) => setCouponDraft({ ...couponDraft, discountType: e.target.value as 'percent' | 'fixed' })} className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm">
                  <option value="percent">Yüzde (%)</option>
                  <option value="fixed">Sabit Tutar (₺)</option>
                </select>
                <input required type="number" min={1} value={couponDraft.value} onChange={(e) => setCouponDraft({ ...couponDraft, value: Number(e.target.value) })} placeholder="Değer" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input required type="number" min={0} value={couponDraft.minCartAmount} onChange={(e) => setCouponDraft({ ...couponDraft, minCartAmount: Number(e.target.value) })} placeholder="Min. Sepet" className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
                <input type="date" value={couponDraft.endDate || ''} onChange={(e) => setCouponDraft({ ...couponDraft, endDate: e.target.value })} className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="w-fit px-5 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium cursor-pointer">
                Kuponu Kaydet
              </button>
            </form>
            <div className="lg:col-span-7 flex flex-col gap-3">
              {coupons.map((c) => (
                <div key={c.code} className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex justify-between items-center text-sm">
                  <div>
                    <span className="font-mono font-semibold text-light-primary">{c.code}</span>
                    <span className="block text-xs text-light-on-surface-variant">
                      {c.discountType === 'percent' ? `%${c.value}` : `₺${c.value}`} indirim · Min. ₺{c.minCartAmount}
                    </span>
                  </div>
                  <button type="button" onClick={async () => { await removeCoupon(c.code); await loadAll(); }} className="text-light-error cursor-pointer" aria-label="Sil">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REVIEWS */}
        {tab === 'reviews' && (
          <div className="flex flex-col gap-3">
            {reviews.length === 0 ? (
              <p className="text-sm text-light-on-surface-variant">Henüz moderasyon bekleyen yorum yok.</p>
            ) : (
              reviews.map((rv) => (
                <div key={rv.id} className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-wrap justify-between gap-3 items-center">
                  <div>
                    <span className="text-xs font-medium text-light-secondary">{rv.productName} · {rv.rating}/5</span>
                    <p className="text-sm text-light-on-surface">{rv.comment}</p>
                    <span className="text-xs text-light-on-surface-variant">{rv.authorName} · {rv.approved ? 'Yayında' : 'Onay Bekliyor'}</span>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={async () => { await approveReview(rv, !rv.approved); await loadAll(); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] bg-light-primary text-light-on-primary text-xs cursor-pointer">
                      <Check className="w-3.5 h-3.5" />
                      {rv.approved ? 'Gizle' : 'Onayla'}
                    </button>
                    <button type="button" onClick={async () => { await removeReview(rv.id); await loadAll(); }} className="px-3 py-1.5 rounded-[4px] border border-light-outline-variant text-light-error text-xs cursor-pointer">
                      Sil
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* CONTENT MANAGEMENT */}
        {tab === 'content' && (
          <form onSubmit={handleSaveSettings} className="max-w-2xl rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={settingsDraft.announcementEnabled} onChange={(e) => setSettingsDraft({ ...settingsDraft, announcementEnabled: e.target.checked })} className="accent-[#033621]" />
              <span>Üst bilgilendirme bandını göster</span>
            </label>
            <input value={settingsDraft.announcementText} onChange={(e) => setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })} placeholder="Duyuru bandı metni" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm" />
            <input value={settingsDraft.heroTitle} onChange={(e) => setSettingsDraft({ ...settingsDraft, heroTitle: e.target.value })} placeholder="Hero Başlığı" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm" />
            <textarea rows={2} value={settingsDraft.heroSubtitle} onChange={(e) => setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })} placeholder="Hero Alt Metni" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm" />
            <input value={settingsDraft.storyTitle} onChange={(e) => setSettingsDraft({ ...settingsDraft, storyTitle: e.target.value })} placeholder="Hikâye Başlığı" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm" />
            <textarea rows={3} value={settingsDraft.storyBody} onChange={(e) => setSettingsDraft({ ...settingsDraft, storyBody: e.target.value })} placeholder="Marka Hikâyesi" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="number" value={settingsDraft.freeShippingThreshold} onChange={(e) => setSettingsDraft({ ...settingsDraft, freeShippingThreshold: Number(e.target.value) })} placeholder="Ücretsiz Kargo Limiti" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm" />
              <input type="number" value={settingsDraft.standardShippingFee} onChange={(e) => setSettingsDraft({ ...settingsDraft, standardShippingFee: Number(e.target.value) })} placeholder="Standart Kargo Ücreti" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm" />
              <input value={settingsDraft.contactEmail || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, contactEmail: e.target.value })} placeholder="İletişim E-posta" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm" />
              <input value={settingsDraft.contactPhone || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, contactPhone: e.target.value })} placeholder="İletişim Telefon" className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm" />
            </div>
            <button type="submit" className="w-fit px-6 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium cursor-pointer">
              Değişiklikleri Kaydet
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
