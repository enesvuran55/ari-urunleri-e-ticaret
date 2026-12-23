import { useEffect, useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, X } from 'lucide-react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../services/seedData';
import { CategoryFilter } from '../types';
import { CATEGORY_LABELS, normalizeTurkish, updateDocumentMeta } from '../utils/format';

type SortOption = 'recommended' | 'bestseller' | 'price_asc' | 'price_desc' | 'newest';

const PAGE_SIZE = 8;

export function ShopPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products } = useStore();

  const initialCategory = (slug as CategoryFilter) || (searchParams.get('kategori') as CategoryFilter) || 'all';
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [regionFilter, setRegionFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [weightFilter, setWeightFilter] = useState('all');
  const [maxPrice, setMaxPrice] = useState(3000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    setCategory((slug as CategoryFilter) || 'all');
    setPage(1);
  }, [slug]);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    if (q !== searchQuery) setSearchQuery(q);
  }, [searchParams]);

  const titleLabel =
    category === 'all' ? 'Tüm Ürünler' : CATEGORY_LABELS[category] || 'Ürünler';

  useEffect(() => {
    updateDocumentMeta(
      `${titleLabel} | Kovan & Öz`,
      'Doğal ham bal, propolis, arı sütü, polen, perga ve özel tadım setlerini filtreleyerek inceleyin.'
    );
  }, [titleLabel]);

  const uniqueRegions = useMemo(
    () => Array.from(new Set(products.map((p) => p.region))),
    [products]
  );
  const uniqueYears = useMemo(
    () => Array.from(new Set(products.map((p) => String(p.harvestYear)))),
    [products]
  );
  const uniqueWeights = useMemo(
    () => Array.from(new Set(products.map((p) => p.netWeight))),
    [products]
  );

  const filtered = useMemo(() => {
    const q = normalizeTurkish(searchQuery);
    const list = products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (regionFilter !== 'all' && p.region !== regionFilter) return false;
      if (yearFilter !== 'all' && String(p.harvestYear) !== yearFilter) return false;
      if (weightFilter !== 'all' && p.netWeight !== weightFilter) return false;
      if (p.price > maxPrice) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (q) {
        const hay = normalizeTurkish(
          `${p.name} ${p.region} ${p.batchCode} ${CATEGORY_LABELS[p.category]} ${p.description}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'bestseller') sorted.sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
    else if (sortBy === 'newest') sorted.sort((a, b) => b.harvestYear - a.harvestYear);
    return sorted;
  }, [products, category, regionFilter, yearFilter, weightFilter, maxPrice, inStockOnly, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setCategory('all');
    setSearchQuery('');
    setRegionFilter('all');
    setYearFilter('all');
    setWeightFilter('all');
    setMaxPrice(3000);
    setInStockOnly(false);
    setSortBy('recommended');
    setPage(1);
    setSearchParams({});
  };

  const FilterControls = (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
        <span className="font-title text-sm font-semibold text-light-on-surface">Filtreler</span>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-light-secondary hover:text-light-on-surface cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Temizle
        </button>
      </div>

      {/* Category */}
      <div className="flex flex-col gap-2">
        <span className="font-label text-xs font-semibold text-light-on-surface">Kategori</span>
        <div className="flex flex-col gap-1 text-sm">
          <button
            type="button"
            onClick={() => { setCategory('all'); setPage(1); }}
            className={`text-left px-2.5 py-1.5 rounded-[4px] cursor-pointer ${
              category === 'all' ? 'bg-light-primary text-light-on-primary font-medium' : 'text-light-on-surface-variant hover:bg-light-surface-container'
            }`}
          >
            Tüm Ürünler
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => { setCategory(cat.id); setPage(1); }}
              className={`text-left px-2.5 py-1.5 rounded-[4px] cursor-pointer ${
                category === cat.id ? 'bg-light-primary text-light-on-primary font-medium' : 'text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-xs">
          <span className="font-label font-semibold text-light-on-surface">Maksimum Fiyat</span>
          <span className="font-mono text-light-secondary tabular-nums">
            ₺{maxPrice.toLocaleString('tr-TR')}
          </span>
        </div>
        <input
          type="range"
          min={200}
          max={3000}
          step={50}
          value={maxPrice}
          onChange={(e) => { setMaxPrice(Number(e.target.value)); setPage(1); }}
          className="w-full accent-[#033621]"
        />
      </div>

      {/* Region */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="filter-region" className="font-label text-xs font-semibold text-light-on-surface">
          Üretim Bölgesi
        </label>
        <select
          id="filter-region"
          value={regionFilter}
          onChange={(e) => { setRegionFilter(e.target.value); setPage(1); }}
          className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-sm focus:outline-none focus:border-light-primary"
        >
          <option value="all">Tüm Bölgeler</option>
          {uniqueRegions.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      {/* Weight */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="filter-weight" className="font-label text-xs font-semibold text-light-on-surface">
          Net Miktar
        </label>
        <select
          id="filter-weight"
          value={weightFilter}
          onChange={(e) => { setWeightFilter(e.target.value); setPage(1); }}
          className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-sm focus:outline-none focus:border-light-primary"
        >
          <option value="all">Tümü</option>
          {uniqueWeights.map((w) => (
            <option key={w} value={w}>{w}</option>
          ))}
        </select>
      </div>

      {/* Year */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="filter-year" className="font-label text-xs font-semibold text-light-on-surface">
          Hasat Yılı
        </label>
        <select
          id="filter-year"
          value={yearFilter}
          onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}
          className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-sm focus:outline-none focus:border-light-primary"
        >
          <option value="all">Tüm Yıllar</option>
          {uniqueYears.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Stock */}
      <label className="inline-flex items-center gap-2 text-sm text-light-on-surface cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => { setInStockOnly(e.target.checked); setPage(1); }}
          className="accent-[#033621]"
        />
        <span>Yalnızca stokta olanlar</span>
      </label>
    </div>
  );

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-10 sm:py-12">
      <div className="flex flex-col gap-2 pb-6 border-b border-light-outline-variant mb-8">
        <h1 className="font-headline text-[30px] sm:text-[38px] font-semibold text-light-on-surface">
          {titleLabel}
        </h1>
        <p className="font-body text-sm text-light-on-surface-variant">
          {filtered.length} ürün listeleniyor
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">{FilterControls}</aside>

        <div className="lg:col-span-9 flex flex-col gap-6">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                placeholder="Ürün, yöre veya parti no ara..."
                className="w-full rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest text-sm font-label font-medium cursor-pointer"
              >
                <Filter className="w-4 h-4" />
                Filtrele
              </button>

              <select
                aria-label="Sıralama"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-sm focus:outline-none focus:border-light-primary"
              >
                <option value="recommended">Önerilen</option>
                <option value="bestseller">En Çok Satanlar</option>
                <option value="price_asc">Fiyat Artan</option>
                <option value="price_desc">Fiyat Azalan</option>
                <option value="newest">En Yeni Ürünler</option>
              </select>
            </div>
          </div>

          {paginated.length === 0 ? (
            <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low p-12 text-center flex flex-col items-center gap-3">
              <h2 className="font-headline text-xl font-semibold">Sonuç bulunamadı</h2>
              <p className="font-body text-sm text-light-on-surface-variant">
                Seçtiğiniz filtrelere uygun ürün bulunamadı. Filtreleri temizleyerek tekrar
                deneyebilirsiniz.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 px-5 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium cursor-pointer"
              >
                Tüm Filtreleri Temizle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
              {paginated.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const n = idx + 1;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    className={`w-9 h-9 rounded-[4px] border font-mono text-sm tabular-nums cursor-pointer ${
                      page === n
                        ? 'bg-light-primary border-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface hover:border-light-primary'
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex justify-end lg:hidden"
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="w-full max-w-xs h-full bg-light-surface p-5 overflow-y-auto animate-drawer-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-2 rounded-[4px] border border-light-outline-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {FilterControls}
          </div>
        </div>
      )}
    </div>
  );
}
