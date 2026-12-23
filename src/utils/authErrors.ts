export type AuthErrorContext = 'login' | 'register' | 'reset' | 'google' | 'verify';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export interface PasswordValidationResult {
  valid: boolean;
  message: string;
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  if (!password) {
    return { valid: false, message: 'Lütfen bir şifre belirleyin.' };
  }
  if (password.length < 8) {
    return { valid: false, message: 'Şifre en az 8 karakter olmalıdır.' };
  }
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(password)) {
    return { valid: false, message: 'Şifre en az bir harf içermelidir.' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Şifre en az bir rakam içermelidir.' };
  }
  return { valid: true, message: '' };
}

export function getFirebaseErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string') return code;
  }
  if (error instanceof Error) {
    const match = error.message.match(/auth\/[a-z0-9-]+/i);
    if (match) return match[0].toLowerCase();
  }
  return '';
}

export function getSafeRedirectPath(nextParam: string | null, fallback = '/hesabim'): string {
  if (!nextParam) return fallback;
  if (!nextParam.startsWith('/') || nextParam.startsWith('//')) return fallback;
  if (nextParam.includes('\\') || nextParam.includes(':')) return fallback;
  return nextParam;
}

export function getAuthErrorMessage(error: unknown, context: AuthErrorContext = 'login'): string {
  const code = getFirebaseErrorCode(error);

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'E-posta veya şifre hatalı.';
    case 'auth/user-not-found':
      return 'Bu e-posta adresiyle kayıtlı kullanıcı bulunamadı.';
    case 'auth/wrong-password':
      return 'Şifreniz hatalı.';
    case 'auth/invalid-email':
      return 'Lütfen geçerli bir e-posta adresi girin.';
    case 'auth/missing-email':
      return 'Lütfen e-posta adresinizi girin.';
    case 'auth/missing-password':
      return 'Lütfen şifrenizi girin.';
    case 'auth/email-already-in-use':
      return 'Bu e-posta adresi zaten kayıtlı. Giriş yapmayı veya şifrenizi yenilemeyi deneyebilirsiniz.';
    case 'auth/weak-password':
      return 'Şifre güvenlik gereksinimlerini karşılamıyor. En az 8 karakter, bir harf ve bir rakam kullanın.';
    case 'auth/user-disabled':
      return 'Bu hesap devre dışı bırakılmıştır. Lütfen destek ekibimizle iletişime geçin.';
    case 'auth/too-many-requests':
      return 'Çok fazla başarısız giriş denemesi. Lütfen daha sonra tekrar deneyin.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantınızı kontrol edin ve tekrar deneyin.';
    case 'auth/operation-not-allowed':
      return 'E-posta/Şifre giriş yöntemi Firebase Console üzerinde henüz etkinleştirilmemiş (Authentication → Sign-in method → Email/Password). Google ile giriş yapabilirsiniz.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google giriş penceresi kapatıldı. Dilerseniz tekrar deneyebilirsiniz.';
    case 'auth/popup-blocked':
      return 'Tarayıcınız açılır pencereyi engelledi. Lütfen açılır pencerelere izin verip tekrar deneyin.';
    case 'auth/account-exists-with-different-credential':
      return 'Bu e-posta adresi farklı bir giriş yöntemiyle kayıtlı. Lütfen daha önce kullandığınız yöntemle giriş yapın.';
    case 'auth/credential-already-in-use':
      return 'Bu kimlik bilgisi zaten başka bir hesapla ilişkilendirilmiş.';
    case 'auth/unauthorized-domain':
      return 'Bu alan adı Firebase Authentication yetkili alan adları listesinde bulunmuyor.';
    case 'auth/requires-recent-login':
      return 'Güvenliğiniz için lütfen çıkış yapıp tekrar giriş yaptıktan sonra bu işlemi deneyin.';
    case 'auth/expired-action-code':
      return 'Doğrulama veya şifre yenileme bağlantısının süresi dolmuş. Lütfen yeni bir bağlantı isteyin.';
    case 'auth/invalid-action-code':
      return 'Geçersiz veya daha önce kullanılmış bağlantı.';
    case 'auth/quota-exceeded':
      return 'Anlık işlem sınırı aşıldı. Lütfen birkaç dakika sonra tekrar deneyin.';
    case 'auth/internal-error':
      return 'Kimlik doğrulama servisinde geçici bir hata oluştu. Lütfen tekrar deneyin.';
    default:
      if (context === 'register') {
        return 'Kayıt işlemi tamamlanamadı. Bilgilerinizi kontrol edip tekrar deneyin.';
      }
      if (context === 'reset') {
        return 'Şifre yenileme isteği gönderilemedi. Lütfen tekrar deneyin.';
      }
      if (context === 'google') {
        return 'Google ile giriş yapılamadı. Lütfen tekrar deneyin.';
      }
      if (context === 'verify') {
        return 'Doğrulama e-postası gönderilemedi. Lütfen daha sonra tekrar deneyin.';
      }
      return 'Giriş işlemi başarısız oldu. Bilgilerinizi kontrol edip tekrar deneyin.';
  }
}
