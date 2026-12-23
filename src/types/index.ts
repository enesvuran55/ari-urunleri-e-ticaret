export type ProductCategory =
  | 'ham-bal'
  | 'propolis'
  | 'ari-sutu'
  | 'polen'
  | 'perga'
  | 'setler';

export type CategoryFilter = 'all' | ProductCategory;

export interface CategoryMeta {
  id: ProductCategory;
  label: string;
  shortDesc: string;
  imageUrl: string;
  imageAlt: string;
}

export interface LabMetric {
  label: string;
  value: string;
  reference: string;
  status: 'uygun' | 'ustun';
}

export interface PollenSource {
  flora: string;
  sharePercent: number;
}

export interface LabReport {
  id: string;
  productId: string;
  batchCode: string;
  laboratory: string;
  accreditationCode?: string;
  analysisDate: string;
  hmf?: string;
  diastase?: string;
  proline?: string;
  moisture?: string;
  deltaC13?: string;
  sucrose?: string;
  pdfUrl?: string;
  metrics?: LabMetric[];
  pollenSpectrum?: PollenSource[];
  summaryNote?: string;
  verified: boolean;
  isDemoSample?: boolean;
  updatedAt?: string;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  categoryLabel?: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  netWeight: string;
  formatLabel?: string;
  stock: number;
  sku: string;
  region: string;
  altitude?: string;
  harvestYear: number;
  harvestSeason?: string;
  batchCode: string;
  imageUrl: string;
  images?: string[];
  tastingNotes?: string[];
  features?: string[];
  usageNote?: string;
  storageNote?: string;
  harvestStory?: string;
  featured?: boolean;
  published: boolean;
  isDemoData?: boolean;
  salesCount?: number;
  seoTitle?: string;
  seoDescription?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RegionOrigin {
  id: string;
  name: string;
  altitude: string;
  flora: string;
  harvestPeriod: string;
  productType: string;
  story: string;
  imageUrl: string;
}

export interface StorefrontSettings {
  announcementText: string;
  announcementEnabled: boolean;
  heroTitle: string;
  heroSubtitle: string;
  storyTitle: string;
  storyBody: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  coldChainFee?: number;
  contactEmail?: string;
  contactPhone?: string;
  updatedAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minCartAmount: number;
  startDate?: string;
  endDate?: string;
  active: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Address {
  id: string;
  title: string;
  recipientName: string;
  phone: string;
  city: string;
  district: string;
  postalCode?: string;
  addressLine: string;
  updatedAt?: string;
}

export type OrderStatus =
  | 'yeni_siparis'
  | 'odeme_bekleniyor'
  | 'odeme_alindi'
  | 'hazirlaniyor'
  | 'kargoya_verildi'
  | 'teslim_edildi'
  | 'iptal_edildi'
  | 'iade_edildi';

export type PaymentMethod = 'demo_card' | 'transfer' | 'cod';
export type ShippingMethod = 'standard' | 'cold_chain';

export interface OrderItem {
  productId: string;
  name: string;
  netWeight: string;
  quantity: number;
  unitPrice: number;
  imageUrl?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  customerName: string;
  phone: string;
  email: string;
  city: string;
  district?: string;
  address: string;
  postalCode?: string;
  invoiceType?: 'bireysel' | 'kurumsal';
  companyName?: string;
  taxNumber?: string;
  taxOffice?: string;
  paymentMethod: PaymentMethod;
  shippingMethod?: ShippingMethod;
  trackingNumber?: string;
  couponCode?: string;
  discountAmount?: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  items: OrderItem[];
  isDemoOrder?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Review {
  id: string;
  productId: string;
  productName?: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}
