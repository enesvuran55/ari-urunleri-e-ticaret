import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  MailCheck,
  MapPin,
  Package,
  RefreshCw,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  cancelUserOrder,
  fetchUserAddresses,
  fetchUserOrders,
  fetchUserProfile,
  removeUserAddress,
  saveUserAddress,
  upsertUserProfile,
} from '../services/firestoreService';
import { Address, OrderRecord } from '../types';
import {
  getAuthErrorMessage,
  getFirebaseErrorCode,
  getSafeRedirectPath,
  isValidEmail,
  validatePasswordStrength,
} from '../utils/authErrors';
import { formatCurrencyTRY, ORDER_STATUS_LABELS, updateDocumentMeta } from '../utils/format';

type AccountTab = 'profil' | 'siparisler' | 'adresler' | 'favoriler';
type AuthMode = 'login' | 'register' | 'reset';

export function AccountPage({ defaultTab = 'profil' }: { defaultTab?: AccountTab }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetPassword,
    sendVerificationEmail,
    refreshCurrentUser,
    signOut,
  } = useAuth();
  const { products, favorites, showToast } = useStore();

  const [tab, setTab] = useState<AccountTab>((searchParams.get('tab') as AccountTab) || defaultTab);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [firstNameInput, setFirstNameInput] = useState('');
  const [lastNameInput, setLastNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [profilePhone, setProfilePhone] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [verifySending, setVerifySending] = useState(false);
  const [verifyRefreshing, setVerifyRefreshing] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState('');
  const [verifyError, setVerifyError] = useState('');

  const [newAddr, setNewAddr] = useState<Omit<Address, 'id'>>({
    title: '',
    recipientName: '',
    phone: '',
    city: '',
    district: '',
    postalCode: '',
    addressLine: '',
  });

  useEffect(() => {
    const paramTab = searchParams.get('tab') as AccountTab | null;
    if (paramTab) setTab(paramTab);
    else setTab(defaultTab);
  }, [defaultTab, searchParams]);

  useEffect(() => {
    updateDocumentMeta(
      'Hesabım | Kovan & Öz',
      'Siparişlerinizi, adreslerinizi ve favori ürünlerinizi yönetin.'
    );
  }, []);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setAddresses([]);
      setProfileName('');
      setProfilePhone('');
      return;
    }
    let active = true;
    setProfileName(user.displayName || '');
    fetchUserProfile(user.uid).then((profile) => {
      if (!active || !profile) return;
      if (profile.displayName) setProfileName(profile.displayName);
      setProfilePhone(profile.phone || '');
    });
    fetchUserOrders(user.uid)
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch(() => {});
    fetchUserAddresses(user.uid)
      .then((data) => {
        if (active) setAddresses(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const switchAuthMode = (nextMode: AuthMode) => {
    setAuthMode(nextMode);
    setAuthError('');
    setAuthInfo('');
    setPasswordInput('');
    setConfirmPasswordInput('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const navigateAfterAuth = () => {
    const target = getSafeRedirectPath(searchParams.get('next'), '/hesabim');
    if (target !== '/hesabim' || searchParams.get('next')) {
      navigate(target, { replace: true });
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthInfo('');
    setGoogleSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('Google hesabınızla giriş yapıldı');
      navigateAfterAuth();
    } catch (err) {
      setAuthError(getAuthErrorMessage(err, 'google'));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');

    const normalizedEmail = emailInput.trim();
    if (!normalizedEmail) {
      setAuthError('Lütfen e-posta adresinizi girin.');
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setAuthError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }

    if (authMode === 'login') {
      if (!passwordInput) {
        setAuthError('Lütfen şifrenizi girin.');
        return;
      }
      setSubmitting(true);
      try {
        await signInWithEmail(normalizedEmail, passwordInput);
        setAuthInfo('Giriş başarılı. Hesabınıza yönlendiriliyorsunuz...');
        showToast('Hesabınıza başarıyla giriş yapıldı');
        navigateAfterAuth();
      } catch (err) {
        setAuthError(getAuthErrorMessage(err, 'login'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (authMode === 'register') {
      const cleanFirst = firstNameInput.trim();
      const cleanLast = lastNameInput.trim();
      if (cleanFirst.length < 2) {
        setAuthError('Lütfen adınızı en az 2 karakter olarak girin.');
        return;
      }
      if (cleanLast.length < 2) {
        setAuthError('Lütfen soyadınızı en az 2 karakter olarak girin.');
        return;
      }
      const pwCheck = validatePasswordStrength(passwordInput);
      if (!pwCheck.valid) {
        setAuthError(pwCheck.message);
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Girdiğiniz şifreler birbiriyle eşleşmiyor.');
        return;
      }
      if (!kvkkAccepted) {
        setAuthError('Kayıt olmak için KVKK Aydınlatma Metni onayını işaretlemelisiniz.');
        return;
      }

      setSubmitting(true);
      try {
        const result = await registerWithEmail(cleanFirst, cleanLast, normalizedEmail, passwordInput);
        if (result.verificationEmailSent) {
          setAuthInfo('Hesabınız oluşturuldu ve doğrulama bağlantısı e-posta adresinize gönderildi.');
          setVerifyNotice('Doğrulama bağlantısı e-posta adresinize gönderildi. Lütfen gelen kutunuzu kontrol edin.');
          showToast('Kayıt başarılı! Doğrulama e-postası gönderildi.');
        } else {
          setAuthInfo('Hesabınız oluşturuldu. Doğrulama e-postasını hesap sayfanızdan tekrar gönderebilirsiniz.');
          showToast('Hesabınız başarıyla oluşturuldu');
        }
        setPasswordInput('');
        setConfirmPasswordInput('');
        navigateAfterAuth();
      } catch (err) {
        setAuthError(getAuthErrorMessage(err, 'register'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Reset password flow — keep response neutral to avoid account enumeration
    setSubmitting(true);
    try {
      await resetPassword(normalizedEmail);
      setAuthInfo(
        'Bu e-posta adresi sistemimizde kayıtlıysa şifre yenileme bağlantısı gönderilmiştir. Gelen kutunuzu ve spam klasörünüzü kontrol edin.'
      );
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      if (code === 'auth/user-not-found') {
        setAuthInfo(
          'Bu e-posta adresi sistemimizde kayıtlıysa şifre yenileme bağlantısı gönderilmiştir. Gelen kutunuzu ve spam klasörünüzü kontrol edin.'
        );
      } else {
        setAuthError(getAuthErrorMessage(err, 'reset'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyNotice('');
    setVerifyError('');
    setVerifySending(true);
    try {
      await sendVerificationEmail();
      setVerifyNotice('Doğrulama bağlantısı e-posta adresinize tekrar gönderildi.');
    } catch (err) {
      setVerifyError(getAuthErrorMessage(err, 'verify'));
    } finally {
      setVerifySending(false);
    }
  };

  const handleRefreshVerification = async () => {
    setVerifyNotice('');
    setVerifyError('');
    setVerifyRefreshing(true);
    try {
      const verified = await refreshCurrentUser();
      if (verified) {
        showToast('E-posta adresiniz başarıyla doğrulandı');
      } else {
        setVerifyNotice('E-posta adresiniz henüz doğrulanmamış görünüyor. Bağlantıya tıkladıktan sonra tekrar deneyin.');
      }
    } catch (err) {
      setVerifyError(getAuthErrorMessage(err, 'verify'));
    } finally {
      setVerifyRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setVerifyNotice('');
      setVerifyError('');
      setAuthError('');
      setAuthInfo('');
      showToast('Oturumunuz kapatıldı', 'info');
      if (defaultTab === 'profil') {
        navigate('/hesabim', { replace: true });
      }
    } catch {
      showToast('Çıkış yapılırken bir sorun oluştu', 'info');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!profileName.trim()) {
      showToast('Ad Soyad alanı boş bırakılamaz', 'info');
      return;
    }
    setProfileSaving(true);
    try {
      await upsertUserProfile({
        uid: user.uid,
        displayName: profileName.trim(),
        email: user.email || '',
        phone: profilePhone.trim(),
      });
      showToast('Profil bilgileriniz güncellendi');
    } catch {
      showToast('Profil bilgileri kaydedilemedi', 'info');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setAddressSaving(true);
    try {
      const id = `addr-${Date.now()}`;
      await saveUserAddress(user.uid, { id, ...newAddr });
      const updated = await fetchUserAddresses(user.uid);
      setAddresses(updated);
      setNewAddr({ title: '', recipientName: '', phone: '', city: '', district: '', postalCode: '', addressLine: '' });
      showToast('Adres kaydedildi');
    } catch {
      showToast('Adres kaydedilemedi', 'info');
    } finally {
      setAddressSaving(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!user) return;
    try {
      await removeUserAddress(user.uid, id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Adres silindi', 'info');
    } catch {
      showToast('Adres silinemedi', 'info');
    }
  };

  const handleCancelOrder = async (order: OrderRecord) => {
    try {
      await cancelUserOrder(order);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: 'iptal_edildi' } : o)));
      showToast('Sipariş iptal edildi', 'info');
    } catch {
      showToast('Sipariş iptal edilemedi', 'info');
    }
  };

  const favoriteProducts = products.filter((p) => favorites.includes(p.id));
  const isBusy = submitting || googleSubmitting;

  if (!authReady) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center text-sm text-light-on-surface-variant flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-light-primary" />
        <span>Yükleniyor...</span>
      </div>
    );
  }

  if (!user && tab !== 'favoriler') {
    return (
      <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
        <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8 flex flex-col gap-5">
          <div className="text-center">
            <h1 className="font-headline text-2xl font-semibold text-light-on-surface">
              {authMode === 'login' && 'Hesabınıza Giriş Yapın'}
              {authMode === 'register' && 'Yeni Hesap Oluşturun'}
              {authMode === 'reset' && 'Şifre Yenileme'}
            </h1>
            <p className="text-xs text-light-on-surface-variant mt-1">
              {authMode === 'reset'
                ? 'Kayıtlı e-posta adresinize şifre yenileme bağlantısı gönderelim.'
                : 'Sipariş takibi, adres defteri ve favorileriniz için oturum açın.'}
            </p>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 rounded-[4px] bg-light-primary text-light-on-primary font-label text-sm font-medium hover:bg-light-primary-container transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {googleSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{googleSubmitting ? 'Google ile bağlanılıyor...' : 'Google ile Devam Et'}</span>
          </button>

          <div className="relative text-center text-xs text-light-on-surface-variant">
            <span className="bg-light-surface-container-lowest px-2 relative z-10">veya e-posta ile</span>
            <div className="absolute inset-x-0 top-1/2 border-t border-light-outline-variant" />
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-[4px] border border-red-300 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{authError}</span>
            </div>
          )}
          {authInfo && (
            <div
              role="status"
              className="rounded-[4px] border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
              <span>{authInfo}</span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} noValidate className="flex flex-col gap-3">
            {authMode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  disabled={isBusy}
                  autoComplete="given-name"
                  value={firstNameInput}
                  onChange={(e) => setFirstNameInput(e.target.value)}
                  placeholder="Ad"
                  aria-label="Ad"
                  className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary disabled:opacity-60"
                />
                <input
                  required
                  disabled={isBusy}
                  autoComplete="family-name"
                  value={lastNameInput}
                  onChange={(e) => setLastNameInput(e.target.value)}
                  placeholder="Soyad"
                  aria-label="Soyad"
                  className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary disabled:opacity-60"
                />
              </div>
            )}

            <input
              required
              disabled={isBusy}
              type="email"
              autoComplete="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="E-posta adresiniz"
              aria-label="E-posta adresiniz"
              className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary disabled:opacity-60"
            />

            {authMode !== 'reset' && (
              <div className="flex flex-col gap-1">
                <div className="relative">
                  <input
                    required
                    disabled={isBusy}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Şifre"
                    aria-label="Şifre"
                    className="w-full rounded-[4px] border border-light-outline-variant pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:border-light-primary disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {authMode === 'register' && (
                  <p className="text-[11px] text-light-on-surface-variant">
                    En az 8 karakter, en az bir harf ve bir rakam içermelidir.
                  </p>
                )}
              </div>
            )}

            {authMode === 'register' && (
              <>
                <div className="relative">
                  <input
                    required
                    disabled={isBusy}
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Şifre tekrar"
                    aria-label="Şifre tekrar"
                    className="w-full rounded-[4px] border border-light-outline-variant pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:border-light-primary disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Şifre tekrarını gizle' : 'Şifre tekrarını göster'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <label className="flex items-start gap-2.5 pt-1 text-[11px] leading-relaxed text-light-on-surface-variant cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isBusy}
                    checked={kvkkAccepted}
                    onChange={(e) => setKvkkAccepted(e.target.checked)}
                    className="mt-0.5 rounded-[2px] border-light-outline-variant accent-light-primary shrink-0"
                  />
                  <span>
                    <Link
                      to="/kvkk"
                      className="text-light-primary underline underline-offset-2 hover:text-light-primary-container"
                    >
                      KVKK Aydınlatma Metni
                    </Link>
                    ’ni okudum; kişisel verilerimin üyelik ve sipariş süreçleri kapsamında işlenmesini onaylıyorum.
                  </span>
                </label>
              </>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="w-full py-2.5 mt-1 rounded-[4px] border border-light-primary text-light-primary font-label text-sm font-medium hover:bg-light-surface-variant/40 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {authMode === 'login' && (submitting ? 'Giriş yapılıyor...' : 'Giriş Yap')}
                {authMode === 'register' && (submitting ? 'Hesap oluşturuluyor...' : 'Kayıt Ol')}
                {authMode === 'reset' && (submitting ? 'Gönderiliyor...' : 'Yenileme Bağlantısı Gönder')}
              </span>
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-light-on-surface-variant pt-1">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => switchAuthMode(authMode === 'login' ? 'register' : 'login')}
              className="hover:text-light-primary cursor-pointer disabled:opacity-60"
            >
              {authMode === 'login' ? 'Hesabınız yok mu? Kayıt olun' : 'Giriş ekranına dön'}
            </button>
            {authMode === 'login' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => switchAuthMode('reset')}
                className="hover:text-light-primary cursor-pointer disabled:opacity-60"
              >
                Şifremi unuttum
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-10 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-5 mb-8">
        <div>
          <h1 className="font-headline text-[28px] sm:text-[34px] font-semibold text-light-on-surface">
            {tab === 'favoriler' && !user ? 'Favorilerim' : `Merhaba, ${user?.displayName || profileName || 'Müşterimiz'}`}
          </h1>
          {user && <p className="text-xs text-light-on-surface-variant mt-0.5">{user.email}</p>}
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-xs font-label font-medium"
            >
              Yönetim Paneli
            </Link>
          )}
          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] border border-light-outline-variant text-xs font-label font-medium hover:bg-light-surface-container cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Çıkış Yap
            </button>
          )}
        </div>
      </div>

      {user && !user.emailVerified && (
        <div className="mb-6 rounded-[4px] border border-amber-300 bg-amber-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <MailCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-medium">E-posta adresiniz henüz doğrulanmamış.</p>
              <p className="text-amber-800/90 mt-0.5">
                Sipariş bildirimleri ve hesap güvenliği için gelen kutunuzdaki doğrulama bağlantısına tıklayın.
              </p>
              {verifyNotice && <p className="text-emerald-800 mt-1.5 font-medium">{verifyNotice}</p>}
              {verifyError && <p className="text-red-800 mt-1.5 font-medium">{verifyError}</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={verifySending}
              onClick={handleResendVerification}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-amber-400 bg-white text-xs font-label font-medium text-amber-900 hover:bg-amber-100/60 cursor-pointer disabled:opacity-60"
            >
              {verifySending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Tekrar Gönder
            </button>
            <button
              type="button"
              disabled={verifyRefreshing}
              onClick={handleRefreshVerification}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-light-primary text-light-on-primary text-xs font-label font-medium hover:bg-light-primary-container cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${verifyRefreshing ? 'animate-spin' : ''}`} />
              Doğruladım
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-8 border-b border-light-outline-variant">
        {user && (
          <>
            <button
              type="button"
              onClick={() => setTab('profil')}
              className={`px-4 py-2 text-sm font-label border-b-2 cursor-pointer ${tab === 'profil' ? 'border-light-primary text-light-primary font-medium' : 'border-transparent text-light-on-surface-variant'}`}
            >
              Profil Bilgileri
            </button>
            <button
              type="button"
              onClick={() => setTab('siparisler')}
              className={`px-4 py-2 text-sm font-label border-b-2 cursor-pointer ${tab === 'siparisler' ? 'border-light-primary text-light-primary font-medium' : 'border-transparent text-light-on-surface-variant'}`}
            >
              Siparişlerim ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('adresler')}
              className={`px-4 py-2 text-sm font-label border-b-2 cursor-pointer ${tab === 'adresler' ? 'border-light-primary text-light-primary font-medium' : 'border-transparent text-light-on-surface-variant'}`}
            >
              Adres Defteri ({addresses.length})
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setTab('favoriler')}
          className={`px-4 py-2 text-sm font-label border-b-2 cursor-pointer ${tab === 'favoriler' ? 'border-light-primary text-light-primary font-medium' : 'border-transparent text-light-on-surface-variant'}`}
        >
          Favorilerim ({favoriteProducts.length})
        </button>
      </div>

      {tab === 'profil' && user && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2 text-light-primary font-title text-sm font-semibold">
            <UserIcon className="w-4 h-4" />
            <span>Kişisel Bilgiler</span>
          </div>
          <input
            required
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            placeholder="Ad Soyad"
            className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary"
          />
          <input
            disabled
            value={user.email || ''}
            className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface-variant"
          />
          <input
            value={profilePhone}
            onChange={(e) => setProfilePhone(e.target.value)}
            placeholder="Telefon (05XX...)"
            className="rounded-[4px] border border-light-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-light-primary"
          />
          <button
            type="submit"
            disabled={profileSaving}
            className="w-fit inline-flex items-center gap-2 px-5 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium cursor-pointer disabled:opacity-60"
          >
            {profileSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{profileSaving ? 'Kaydediliyor...' : 'Kaydet'}</span>
          </button>
        </form>
      )}

      {tab === 'siparisler' && user && (
        <div className="flex flex-col gap-4">
          {orders.length === 0 ? (
            <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low p-10 text-center flex flex-col items-center gap-3">
              <Package className="w-8 h-8 text-light-outline" />
              <p className="text-sm text-light-on-surface-variant">Henüz kayıtlı siparişiniz bulunmuyor.</p>
              <Link to="/urunler" className="px-5 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium">
                Alışverişe Başla
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.id}
                className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-medium text-light-secondary tabular-nums">
                      #{order.orderNumber}
                    </span>
                    <span className="text-xs text-light-on-surface-variant tabular-nums">
                      {order.createdAt?.slice(0, 10)}
                    </span>
                  </div>
                  <span className="text-xs font-label font-semibold text-light-primary">
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>
                <p className="text-sm text-light-on-surface">
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(' · ')}
                </p>
                {order.trackingNumber && (
                  <p className="text-xs font-mono text-light-on-surface-variant">
                    Kargo Takip No: {order.trackingNumber}
                  </p>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/60">
                  <span className="font-title font-semibold tabular-nums">
                    {formatCurrencyTRY(order.total)}
                  </span>
                  {order.status === 'yeni_siparis' && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(order)}
                      className="text-xs font-medium text-light-error hover:underline cursor-pointer"
                    >
                      Siparişi İptal Et
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'adresler' && user && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 flex flex-col gap-4">
            {addresses.length === 0 ? (
              <p className="text-sm text-light-on-surface-variant">Kayıtlı teslimat adresiniz yok.</p>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex justify-between gap-3"
                >
                  <div>
                    <h3 className="font-title text-sm font-semibold flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-light-primary" />
                      {addr.title}
                    </h3>
                    <p className="text-xs text-light-on-surface mt-1">
                      {addr.recipientName} · {addr.phone}
                    </p>
                    <p className="text-xs text-light-on-surface-variant mt-0.5">
                      {addr.addressLine}, {addr.district} / {addr.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="text-light-on-surface-variant hover:text-light-error cursor-pointer"
                    aria-label="Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-6 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3"
          >
            <h3 className="font-title text-sm font-semibold">Yeni Adres Ekle</h3>
            <input
              required
              value={newAddr.title}
              onChange={(e) => setNewAddr({ ...newAddr, title: e.target.value })}
              placeholder="Adres Başlığı (Ev, İş)"
              className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm focus:outline-none focus:border-light-primary"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                value={newAddr.recipientName}
                onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                placeholder="Alıcı Ad Soyad"
                className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm focus:outline-none focus:border-light-primary"
              />
              <input
                required
                value={newAddr.phone}
                onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                placeholder="Telefon"
                className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm focus:outline-none focus:border-light-primary"
              />
              <input
                required
                value={newAddr.city}
                onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                placeholder="İl"
                className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm focus:outline-none focus:border-light-primary"
              />
              <input
                required
                value={newAddr.district}
                onChange={(e) => setNewAddr({ ...newAddr, district: e.target.value })}
                placeholder="İlçe"
                className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm focus:outline-none focus:border-light-primary"
              />
            </div>
            <textarea
              required
              rows={2}
              value={newAddr.addressLine}
              onChange={(e) => setNewAddr({ ...newAddr, addressLine: e.target.value })}
              placeholder="Açık adres"
              className="rounded-[4px] border border-light-outline-variant px-3 py-2 text-sm resize-none focus:outline-none focus:border-light-primary"
            />
            <button
              type="submit"
              disabled={addressSaving}
              className="w-fit inline-flex items-center gap-2 px-5 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-sm font-label font-medium cursor-pointer disabled:opacity-60"
            >
              {addressSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{addressSaving ? 'Kaydediliyor...' : 'Adresi Kaydet'}</span>
            </button>
          </form>
        </div>
      )}

      {tab === 'favoriler' &&
        (favoriteProducts.length === 0 ? (
          <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low p-10 text-center text-sm text-light-on-surface-variant">
            Henüz favori ürününüz bulunmuyor.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {favoriteProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ))}
    </div>
  );
}
