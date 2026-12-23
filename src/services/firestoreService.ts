import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  Address,
  Coupon,
  LabReport,
  OrderRecord,
  OrderStatus,
  Product,
  RegionOrigin,
  Review,
  StorefrontSettings,
  UserProfile,
} from '../types';
import { slugifyId } from '../utils/format';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
import {
  DEFAULT_SETTINGS,
  SEED_COUPONS,
  SEED_LAB_REPORTS,
  SEED_PRODUCTS,
  SEED_REGIONS,
} from './seedData';

const nowIso = () => new Date().toISOString();

/* ---------------- Storefront Settings ---------------- */
export async function fetchStorefrontSettings(): Promise<StorefrontSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'storefront'));
    if (snap.exists()) {
      return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<StorefrontSettings>) };
    }
    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveStorefrontSettings(settings: StorefrontSettings): Promise<void> {
  const path = 'settings/storefront';
  try {
    await setDoc(doc(db, 'settings', 'storefront'), {
      ...settings,
      updatedAt: nowIso(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/* ---------------- Products ---------------- */
export async function fetchProducts(includeUnpublished = false): Promise<Product[]> {
  try {
    const q = includeUnpublished
      ? query(collection(db, 'products'), limit(100))
      : query(collection(db, 'products'), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return includeUnpublished ? [] : SEED_PRODUCTS;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch {
    return includeUnpublished ? [] : SEED_PRODUCTS;
  }
}

export async function saveProduct(product: Product): Promise<void> {
  const id = slugifyId(product.id || product.name);
  const path = `products/${id}`;
  try {
    await setDoc(doc(db, 'products', id), {
      ...product,
      id,
      updatedAt: nowIso(),
      createdAt: product.createdAt || nowIso(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------------- Lab Reports ---------------- */
export async function fetchLabReports(includeUnverified = false): Promise<LabReport[]> {
  try {
    const q = includeUnverified
      ? query(collection(db, 'labReports'), limit(100))
      : query(collection(db, 'labReports'), where('verified', '==', true), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return includeUnverified ? [] : SEED_LAB_REPORTS;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LabReport, 'id'>) }));
  } catch {
    return includeUnverified ? [] : SEED_LAB_REPORTS;
  }
}

export async function saveLabReport(report: LabReport): Promise<void> {
  const id = slugifyId(report.id || `rep-${report.batchCode}`);
  const path = `labReports/${id}`;
  try {
    await setDoc(doc(db, 'labReports', id), {
      ...report,
      id,
      updatedAt: nowIso(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeLabReport(reportId: string): Promise<void> {
  const path = `labReports/${reportId}`;
  try {
    await deleteDoc(doc(db, 'labReports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------------- Regions ---------------- */
export async function fetchRegions(): Promise<RegionOrigin[]> {
  try {
    const snap = await getDocs(query(collection(db, 'regions'), limit(30)));
    if (snap.empty) return SEED_REGIONS;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RegionOrigin, 'id'>) }));
  } catch {
    return SEED_REGIONS;
  }
}

export async function saveRegion(region: RegionOrigin): Promise<void> {
  const id = slugifyId(region.id || region.name);
  try {
    await setDoc(doc(db, 'regions', id), { ...region, id });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `regions/${id}`);
  }
}

/* ---------------- Coupons ---------------- */
export async function validateCouponCode(code: string): Promise<Coupon | null> {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!normalized) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', normalized));
    if (snap.exists()) {
      const data = { id: snap.id, ...(snap.data() as Omit<Coupon, 'id'>) };
      return data.active ? data : null;
    }
  } catch {
    // fallback to seed check for demo preview before seeding
  }
  const seedMatch = SEED_COUPONS.find((c) => c.code === normalized && c.active);
  return seedMatch || null;
}

export async function fetchCoupons(): Promise<Coupon[]> {
  try {
    const snap = await getDocs(query(collection(db, 'coupons'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'coupons');
  }
}

export async function saveCoupon(coupon: Coupon): Promise<void> {
  const code = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  try {
    await setDoc(doc(db, 'coupons', code), { ...coupon, id: code, code });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `coupons/${code}`);
  }
}

export async function removeCoupon(code: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${code}`);
  }
}

/* ---------------- Users, Addresses, Favorites ---------------- */
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch {
    return null;
  }
}

export async function ensureUserProfile(profile: UserProfile): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    const refDoc = doc(db, 'users', profile.uid);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        uid: profile.uid,
        displayName: (profile.displayName || 'Müşteri').slice(0, 120),
        email: profile.email,
        phone: (profile.phone || '').slice(0, 32),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertUserProfile(profile: UserProfile): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    const refDoc = doc(db, 'users', profile.uid);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        uid: profile.uid,
        displayName: (profile.displayName || 'Müşteri').slice(0, 120),
        email: profile.email,
        phone: (profile.phone || '').slice(0, 32),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });
    } else {
      const existingData = snap.data() as Partial<UserProfile>;
      await updateDoc(refDoc, {
        displayName: (profile.displayName || existingData.displayName || 'Müşteri').slice(0, 120),
        phone:
          profile.phone !== undefined
            ? profile.phone.slice(0, 32)
            : (existingData.phone || '').slice(0, 32),
        updatedAt: nowIso(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserAddresses(uid: string): Promise<Address[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'addresses'), limit(20)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Address, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/addresses`);
  }
}

export async function saveUserAddress(uid: string, address: Address): Promise<void> {
  const id = slugifyId(address.id || `addr-${Date.now()}`);
  try {
    await setDoc(doc(db, 'users', uid, 'addresses', id), {
      title: address.title,
      recipientName: address.recipientName,
      phone: address.phone,
      city: address.city,
      district: address.district,
      postalCode: address.postalCode || '',
      addressLine: address.addressLine,
      updatedAt: nowIso(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/addresses/${id}`);
  }
}

export async function removeUserAddress(uid: string, addressId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/addresses/${addressId}`);
  }
}

export async function fetchUserFavorites(uid: string): Promise<string[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'favorites'), limit(100)));
    return snap.docs.map((d) => d.id);
  } catch {
    return [];
  }
}

export async function toggleUserFavoriteDoc(
  uid: string,
  productId: string,
  add: boolean
): Promise<void> {
  const path = `users/${uid}/favorites/${productId}`;
  try {
    if (add) {
      await setDoc(doc(db, 'users', uid, 'favorites', productId), {
        productId,
        createdAt: nowIso(),
      });
    } else {
      await deleteDoc(doc(db, 'users', uid, 'favorites', productId));
    }
  } catch (error) {
    handleFirestoreError(error, add ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

/* ---------------- Orders ---------------- */
export async function createOrderDoc(order: OrderRecord): Promise<void> {
  const { id: rawId, ...payload } = order;
  const id = slugifyId(rawId || order.orderNumber);
  try {
    await setDoc(doc(db, 'orders', id), {
      ...payload,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
  }
}

export async function fetchUserOrders(uid: string): Promise<OrderRecord[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }));
  } catch (error) {
    // Fallback without orderBy if index isn't built yet
    try {
      const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(50));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  }
}

export async function fetchAllOrders(): Promise<OrderRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), limit(150)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function updateOrderAdmin(
  order: OrderRecord,
  status: OrderStatus,
  trackingNumber: string
): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const { id: _id, ...rest } = order;
    await updateDoc(doc(db, 'orders', order.id), {
      ...rest,
      status,
      trackingNumber: trackingNumber.trim(),
      updatedAt: nowIso(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelUserOrder(order: OrderRecord): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    await updateDoc(doc(db, 'orders', order.id), {
      status: 'iptal_edildi',
      updatedAt: nowIso(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/* ---------------- Reviews ---------------- */
export async function fetchReviewsForProduct(productId: string): Promise<Review[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('productId', '==', productId),
      where('approved', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchApprovedReviews(maxCount = 6): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), where('approved', '==', true), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllReviews(): Promise<Review[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function submitReview(review: Omit<Review, 'id' | 'createdAt' | 'approved'>): Promise<void> {
  const id = `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      productId: review.productId,
      productName: review.productName || '',
      userId: review.userId,
      authorName: review.authorName,
      rating: review.rating,
      comment: review.comment,
      approved: false,
      createdAt: nowIso(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function approveReview(review: Review, approved: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', review.id), {
      productId: review.productId,
      productName: review.productName || '',
      userId: review.userId,
      authorName: review.authorName,
      rating: review.rating,
      comment: review.comment,
      approved,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${review.id}`);
  }
}

export async function removeReview(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

/* ---------------- Newsletter ---------------- */
export async function subscribeNewsletter(email: string, kvkkAccepted: boolean): Promise<void> {
  const id = `sub-${slugifyId(email)}`;
  try {
    await setDoc(doc(db, 'newsletter', id), {
      email: email.trim().toLowerCase(),
      kvkkAccepted,
      createdAt: nowIso(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `newsletter/${id}`);
  }
}

/* ---------------- Storage Uploads (Product Images & Lab PDFs) ---------------- */
export async function uploadAssetToStorage(file: File, folder: 'products' | 'reports'): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `${folder}/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

/* ---------------- Explicit Admin One-Click Catalog Seed ---------------- */
export async function seedCatalogToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'settings', 'storefront'), {
      ...DEFAULT_SETTINGS,
      updatedAt: nowIso(),
    });
    SEED_PRODUCTS.forEach((product) => {
      batch.set(doc(db, 'products', product.id), {
        ...product,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });
    });
    SEED_LAB_REPORTS.forEach((report) => {
      batch.set(doc(db, 'labReports', report.id), {
        ...report,
        updatedAt: nowIso(),
      });
    });
    SEED_REGIONS.forEach((region) => {
      batch.set(doc(db, 'regions', region.id), region);
    });
    SEED_COUPONS.forEach((coupon) => {
      batch.set(doc(db, 'coupons', coupon.code), coupon);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}
