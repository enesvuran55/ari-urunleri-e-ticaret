import { FormEvent, useState } from 'react';
import {
  Heart,
  Hexagon,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CartDrawer } from '../components/CartDrawer';
import { CookieBanner } from '../components/CookieBanner';
import { LabReportDrawer } from '../components/LabReportDrawer';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../services/seedData';

const NAV_LINKS = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Bal Çeşitleri', to: '/kategori/ham-bal' },
  { label: 'Propolis', to: '/kategori/propolis' },
  { label: 'Arı Sütü', to: '/kategori/ari-sutu' },
  { label: 'Polen ve Perga', to: '/kategori/polen' },
  { label: 'Analiz Raporları', to: '/analiz-raporlari' },
  { label: 'Hikâyemiz', to: '/hikayemiz' },
];

export function MainLayout() {
  const { settings, cartCount, favorites, setCartDrawerOpen } = useStore();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/urunler?q=${encodeURIComponent(q)}` : '/urunler');
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Admin-editable announcement strip */}
      {settings.announcementEnabled && settings.announcementText && (
        <div className="bg-light-primary text-light-on-primary border-b border-light-primary-container">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-1.5 flex items-center justify-between gap-4 text-[11px] sm:text-xs font-label">
            <p className="truncate mx-auto md:mx-0">{settings.announcementText}</p>
            <div className="hidden md:flex items-center gap-4 shrink-0 text-light-on-primary/90">
              <Link to="/hesabim?tab=siparisler" className="hover:underline underline-offset-2 whitespace-nowrap">
                Sipariş Takibi
              </Link>
              <Link to="/urunler" className="hover:underline underline-offset-2 whitespace-nowrap">
                Mağaza
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Sticky main header */}
      <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur-sm border-b border-light-outline-variant">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-light-primary whitespace-nowrap shrink-0"
          >
            <Hexagon className="w-6 h-6 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-headline text-[21px] sm:text-[24px] font-semibold tracking-[-0.015em] text-light-on-surface leading-none">
              Kovan &amp; Öz
            </span>
          </Link>

          <nav aria-label="Ana menü" className="hidden xl:flex items-center gap-5">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `font-label text-[13px] font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-light-primary border-light-primary'
                      : 'text-light-on-surface-variant border-transparent hover:text-light-on-surface'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Arama aç"
              className="w-9 h-9 rounded-[4px] border border-transparent hover:border-light-outline-variant hover:bg-light-surface-container flex items-center justify-center text-light-on-surface transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            <Link
              to="/hesabim"
              aria-label={user ? 'Hesabım' : 'Giriş Yap'}
              className="w-9 h-9 rounded-[4px] border border-transparent hover:border-light-outline-variant hover:bg-light-surface-container flex items-center justify-center text-light-on-surface transition-colors"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </Link>

            <Link
              to="/favorilerim"
              aria-label={`Favorilerim, ${favorites.length} ürün`}
              className="relative w-9 h-9 rounded-[4px] border border-transparent hover:border-light-outline-variant hover:bg-light-surface-container flex items-center justify-center text-light-on-surface transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.75} />
              {favorites.length > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-light-primary text-light-on-primary text-[10px] font-medium flex items-center justify-center tabular-nums">
                  {favorites.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`Sepetim, ${cartCount} ürün`}
              className="relative inline-flex items-center justify-center w-10 h-9 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container transition-colors cursor-pointer ml-1"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-light-secondary text-light-on-secondary text-[11px] font-label font-medium flex items-center justify-center tabular-nums leading-none">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Menüyü kapat' : 'Menüyü aç'}
              aria-expanded={mobileOpen}
              className="xl:hidden w-9 h-9 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest flex items-center justify-center text-light-on-surface cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Inline header search bar */}
        {searchOpen && (
          <div className="border-t border-light-outline-variant bg-light-surface-container-low px-4 sm:px-6 lg:px-12 py-3 animate-fade-in">
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex gap-2">
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ürün adı, yöre veya parti numarası (ör. AR-2026-112)..."
                className="flex-1 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2 text-sm focus:outline-none focus:border-light-primary"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
              >
                Ara
              </button>
            </form>
          </div>
        )}

        {/* Mobile navigation */}
        {mobileOpen && (
          <nav
            aria-label="Mobil menü"
            className="xl:hidden border-t border-light-outline-variant bg-light-surface px-4 py-3 flex flex-col gap-1 animate-fade-in"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-[4px] font-label text-sm font-medium text-light-on-surface hover:bg-light-surface-container"
              >
                {item.label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-[4px] font-label text-sm font-medium text-light-primary hover:bg-light-surface-container"
              >
                Yönetim Paneli
              </Link>
            )}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Editorial Footer */}
      <footer className="bg-light-surface-container-low border-t border-light-outline-variant text-light-on-surface">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-12 sm:py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-4 flex flex-col gap-3">
            <Link to="/" className="inline-flex items-center gap-2 text-light-primary w-fit">
              <Hexagon className="w-5 h-5" strokeWidth={1.75} />
              <span className="font-headline text-xl font-semibold text-light-on-surface">
                Kovan &amp; Öz
              </span>
            </Link>
            <p className="font-body text-sm leading-[22px] text-light-on-surface-variant max-w-sm">
              Anadolu’nun yüksek yaylalarından ve orman ekosistemlerinden izlenebilir, ısıl işlem
              görmemiş ham bal ve arı ürünleri.
            </p>
            <div className="text-xs text-light-on-surface-variant flex flex-col gap-1 pt-1">
              <span>{settings.contactEmail || 'destek@kovanoz.com'}</span>
              <span className="tabular-nums">{settings.contactPhone || '+90 (212) 555 01 40'}</span>
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-2.5">
            <h3 className="font-title text-sm font-semibold text-light-on-surface">Kategoriler</h3>
            <div className="flex flex-col gap-1.5 text-xs sm:text-[13px] text-light-on-surface-variant">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/kategori/${cat.id}`}
                  className="hover:text-light-primary transition-colors w-fit"
                >
                  {cat.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-2.5">
            <h3 className="font-title text-sm font-semibold text-light-on-surface">
              Kurumsal &amp; Destek
            </h3>
            <div className="flex flex-col gap-1.5 text-xs sm:text-[13px] text-light-on-surface-variant">
              <Link to="/hikayemiz" className="hover:text-light-primary w-fit">
                Hikâyemiz ve Yöreler
              </Link>
              <Link to="/analiz-raporlari" className="hover:text-light-primary w-fit">
                Analiz Raporları
              </Link>
              <Link to="/sss" className="hover:text-light-primary w-fit">
                Sıkça Sorulan Sorular
              </Link>
              <Link to="/iade-kosullari" className="hover:text-light-primary w-fit">
                İade ve Teslimat Koşulları
              </Link>
              <Link to="/hesabim" className="hover:text-light-primary w-fit">
                Hesabım ve Sipariş Takibi
              </Link>
              <Link to="/admin" className="hover:text-light-primary w-fit">
                Yönetim Paneli
              </Link>
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-2.5">
            <h3 className="font-title text-sm font-semibold text-light-on-surface">
              Yasal Bilgilendirme
            </h3>
            <div className="flex flex-col gap-1.5 text-xs sm:text-[13px] text-light-on-surface-variant">
              <Link to="/kvkk" className="hover:text-light-primary w-fit">
                KVKK Aydınlatma Metni
              </Link>
              <Link to="/gizlilik" className="hover:text-light-primary w-fit">
                Gizlilik Politikası
              </Link>
              <Link to="/mesafeli-satis" className="hover:text-light-primary w-fit">
                Mesafeli Satış Sözleşmesi
              </Link>
              <Link to="/on-bilgilendirme" className="hover:text-light-primary w-fit">
                Ön Bilgilendirme Formu
              </Link>
              <Link to="/cerez-politikasi" className="hover:text-light-primary w-fit">
                Çerez Politikası
              </Link>
            </div>
            <p className="text-[11px] leading-[16px] text-light-on-surface-variant/85 pt-2">
              Ürünlerimiz gıda takviyesi veya gıda niteliğindedir; hastalıkların önlenmesi veya
              tedavisi amacıyla kullanılmaz.
            </p>
          </div>
        </div>

        <div className="border-t border-light-outline-variant">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-light-on-surface-variant">
            <span className="tabular-nums">© 2026 Kovan &amp; Öz · Tüm hakları saklıdır.</span>
            <span>Türkiye geneli özenli cam kavanoz ve soğuk zincir gönderim.</span>
          </div>
        </div>
      </footer>

      <CartDrawer />
      <LabReportDrawer />
      <CookieBanner />
    </div>
  );
}
