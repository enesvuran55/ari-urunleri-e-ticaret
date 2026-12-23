import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { MainLayout } from './layouts/MainLayout';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { LabReportsPage } from './pages/LabReportsPage';
import { LegalPage } from './pages/LegalPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { StoryPage } from './pages/StoryPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StoreProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/admin" element={<AdminDashboardPage />} />

              <Route element={<MainLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/urunler" element={<ShopPage />} />
                <Route path="/kategori/:slug" element={<ShopPage />} />
                <Route path="/urun/:id" element={<ProductDetailPage />} />
                <Route path="/analiz-raporlari" element={<LabReportsPage />} />
                <Route path="/hikayemiz" element={<StoryPage />} />
                <Route path="/sepet" element={<CartPage />} />
                <Route path="/odeme" element={<CheckoutPage />} />
                <Route path="/hesabim" element={<AccountPage defaultTab="profil" />} />
                <Route path="/favorilerim" element={<AccountPage defaultTab="favoriler" />} />
                <Route path="/sss" element={<LegalPage type="sss" />} />
                <Route path="/kvkk" element={<LegalPage type="kvkk" />} />
                <Route path="/gizlilik" element={<LegalPage type="gizlilik" />} />
                <Route path="/mesafeli-satis" element={<LegalPage type="mesafeli-satis" />} />
                <Route path="/on-bilgilendirme" element={<LegalPage type="on-bilgilendirme" />} />
                <Route path="/iade-kosullari" element={<LegalPage type="iade-kosullari" />} />
                <Route path="/cerez-politikasi" element={<LegalPage type="cerez-politikasi" />} />
                <Route path="*" element={<HomePage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </StoreProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
