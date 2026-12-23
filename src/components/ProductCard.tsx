import { Heart, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { CATEGORY_LABELS, formatCurrencyTRY } from '../utils/format';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, favorites, toggleFavorite } = useStore();
  const isFav = favorites.includes(product.id);
  const hasDiscount =
    typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.price;

  return (
    <article className="group rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden flex flex-col justify-between h-full transition-colors duration-150 hover:border-light-primary">
      <div className="flex flex-col flex-1">
        <div className="relative aspect-[4/3] bg-light-surface-container-low overflow-hidden border-b border-light-outline-variant">
          <Link to={`/urun/${product.id}`} className="block w-full h-full">
            <SafeImage
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              fallbackTitle={product.name}
              fallbackSubtitle={product.region}
            />
          </Link>

          <button
            type="button"
            onClick={() => toggleFavorite(product.id)}
            aria-label={isFav ? `${product.name} favorilerden çıkar` : `${product.name} favorilere ekle`}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer ${
              isFav
                ? 'bg-light-primary border-light-primary text-light-on-primary'
                : 'bg-light-surface-container-lowest/90 border-light-outline-variant text-light-on-surface-variant hover:text-light-primary'
            }`}
          >
            <Heart
              className="w-4 h-4"
              strokeWidth={1.75}
              fill={isFav ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-1.5 flex-1">
          <div className="flex items-center justify-between gap-2 text-xs text-light-secondary font-medium">
            <span className="truncate">{CATEGORY_LABELS[product.category]}</span>
            <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums shrink-0">
              {product.harvestYear}
            </span>
          </div>

          <h3 className="font-title text-[15px] leading-[22px] font-semibold text-light-on-surface">
            <Link
              to={`/urun/${product.id}`}
              className="hover:text-light-primary transition-colors line-clamp-2"
            >
              {product.name}
            </Link>
          </h3>

          <p className="font-body text-xs leading-[18px] text-light-on-surface-variant truncate">
            {product.netWeight}
            <span aria-hidden="true" className="mx-1.5 text-light-outline-variant">
              ·
            </span>
            {product.region}
          </p>
        </div>
      </div>

      <footer className="px-4 pb-4 pt-3 flex items-center justify-between gap-2 border-t border-light-outline-variant">
        <div className="flex flex-col leading-tight">
          {hasDiscount && (
            <span className="font-mono text-[11px] text-light-on-surface-variant line-through tabular-nums">
              {formatCurrencyTRY(product.compareAtPrice!)}
            </span>
          )}
          <span className="font-title text-[17px] font-semibold text-light-on-surface tabular-nums whitespace-nowrap">
            {formatCurrencyTRY(product.price)}
          </span>
        </div>

        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={() => addToCart(product, 1)}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-light-primary text-light-on-primary font-label text-xs sm:text-[13px] font-medium transition-colors duration-150 hover:bg-light-primary-container disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{product.stock > 0 ? 'Sepete Ekle' : 'Tükendi'}</span>
        </button>
      </footer>
    </article>
  );
}
