import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-8 text-center flex flex-col gap-4">
            <h1 className="font-headline text-2xl font-semibold">Beklenmeyen bir hata oluştu</h1>
            <p className="font-body text-sm text-light-on-surface-variant">
              İşleminiz tamamlanamadı. Sayfayı yenileyerek tekrar deneyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mx-auto px-5 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary font-label text-sm font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
