import { OrderStatus, ProductCategory } from '../types';

export function formatCurrencyTRY(amount: number): string {
  return `₺${amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function normalizeTurkish(input: string): string {
  return input.toLocaleLowerCase('tr-TR').trim();
}

export function slugifyId(input: string): string {
  const trMap: Record<string, string> = {
    ğ: 'g',
    Ğ: 'g',
    ü: 'u',
    Ü: 'u',
    ş: 's',
    Ş: 's',
    ı: 'i',
    İ: 'i',
    ö: 'o',
    Ö: 'o',
    ç: 'c',
    Ç: 'c',
  };
  const replaced = input
    .split('')
    .map((ch) => trMap[ch] || ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return replaced || `item-${Date.now()}`;
}

export function isSafeUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  'ham-bal': 'Ham Bal',
  propolis: 'Propolis',
  'ari-sutu': 'Arı Sütü',
  polen: 'Polen',
  perga: 'Perga (Arı Ekmeği)',
  setler: 'Özel Ürün Setleri',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  yeni_siparis: 'Yeni Sipariş',
  odeme_bekleniyor: 'Ödeme Bekleniyor',
  odeme_alindi: 'Ödeme Alındı',
  hazirlaniyor: 'Hazırlanıyor',
  kargoya_verildi: 'Kargoya Verildi',
  teslim_edildi: 'Teslim Edildi',
  iptal_edildi: 'İptal Edildi',
  iade_edildi: 'İade Edildi',
};

export function updateDocumentMeta(
  title: string,
  description: string,
  jsonLd?: Record<string, unknown>
) {
  document.title = title;

  const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', 'name', 'description', description);
  setMeta('meta[property="og:title"]', 'property', 'og:title', title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', description);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

  const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

  let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);

  const scriptId = 'kovan-oz-jsonld';
  const existingScript = document.getElementById(scriptId);
  if (existingScript) existingScript.remove();
  if (jsonLd) {
    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
  }
}
