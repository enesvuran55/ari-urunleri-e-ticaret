import { useState } from 'react';
import { Link } from 'react-router-dom';

const COOKIE_KEY = 'kovan_oz_cookie_consent_v1';

export function CookieBanner() {
  const [visible, setVisible] = useState(() => {
    try {
      return !window.localStorage.getItem(COOKIE_KEY);
    } catch {
      return false;
    }
  });

  if (!visible) return null;

  const dismiss = (value: 'accepted' | 'essential') => {
    try {
      window.localStorage.setItem(COOKIE_KEY, value);
    } catch {
      // ignore
    }
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Çerez tercihi"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-40 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4 shadow-[0_8px_24px_rgba(0,0,0,0.08)] flex flex-col gap-3"
    >
      <p className="font-body text-xs leading-[19px] text-light-on-surface-variant">
        Alışveriş deneyiminizi sürdürebilmek ve sepetinizi koruyabilmek için zorunlu çerezler
        kullanıyoruz. Detaylar için{' '}
        <Link to="/cerez-politikasi" className="text-light-primary underline underline-offset-2">
          Çerez Politikası
        </Link>{' '}
        sayfamızı inceleyebilirsiniz.
      </p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => dismiss('essential')}
          className="px-3 py-1.5 rounded-[4px] border border-light-outline-variant text-xs font-label font-medium text-light-on-surface hover:bg-light-surface-container transition-colors cursor-pointer"
        >
          Yalnızca Zorunlu
        </button>
        <button
          type="button"
          onClick={() => dismiss('accepted')}
          className="px-3 py-1.5 rounded-[4px] bg-light-primary text-xs font-label font-medium text-light-on-primary hover:bg-light-primary-container transition-colors cursor-pointer"
        >
          Kabul Et
        </button>
      </div>
    </div>
  );
}
