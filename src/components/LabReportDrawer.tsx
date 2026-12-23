import { useEffect } from 'react';
import { Download, ExternalLink, Printer, ShieldCheck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isSafeUrl } from '../utils/format';

export function LabReportDrawer() {
  const { activeLabReport, setActiveLabReport, labReports, products } = useStore();

  useEffect(() => {
    if (!activeLabReport) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveLabReport(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeLabReport, setActiveLabReport]);

  if (!activeLabReport) return null;

  const linkedProduct = products.find((p) => p.id === activeLabReport.productId);
  const safePdfUrl = isSafeUrl(activeLabReport.pdfUrl) ? activeLabReport.pdfUrl : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-light-on-surface/50 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lab-drawer-title"
      onClick={() => setActiveLabReport(null)}
    >
      <div
        className="w-full max-w-2xl h-full bg-light-surface border-l border-light-outline-variant overflow-y-auto flex flex-col animate-drawer-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-light-surface border-b border-light-outline-variant px-5 sm:px-7 py-4 flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="font-mono text-xs font-medium text-light-secondary tabular-nums">
              Parti Kodu: {activeLabReport.batchCode}
            </span>
            <h2
              id="lab-drawer-title"
              className="font-headline text-xl sm:text-2xl font-semibold text-light-on-surface"
            >
              Laboratuvar Analiz Raporu
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setActiveLabReport(null)}
            aria-label="Raporu kapat"
            className="inline-flex items-center justify-center w-9 h-9 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-5 sm:p-7 flex flex-col gap-6 flex-1">
          {activeLabReport.isDemoSample && (
            <div className="rounded-[4px] border border-accent/50 bg-light-secondary-container/20 px-4 py-3 text-xs sm:text-[13px] leading-[20px] text-light-on-secondary-container">
              <strong>Gösterim Notu:</strong> Bu kayıt arayüz şablonu için hazırlanmış örnek bir
              kayıttır; gerçek ve doğrulanmış laboratuvar belgesi yerine geçmez. Yöneticiniz
              gerçek PDF raporlarını <strong>/admin</strong> panelinden yükleyebilir.
            </div>
          )}

          {labReports.length > 1 && (
            <div className="flex flex-col gap-2">
              <span className="font-label text-xs font-medium text-light-on-surface-variant">
                Kayıtlı partiler
              </span>
              <div className="flex flex-wrap gap-1.5">
                {labReports.map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => setActiveLabReport(rep)}
                    className={`px-3 py-1.5 rounded-[4px] font-mono text-xs border transition-colors cursor-pointer ${
                      rep.id === activeLabReport.id
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    {rep.batchCode}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border-y border-light-outline-variant py-4 flex flex-col gap-1.5">
            {linkedProduct && (
              <h3 className="font-title text-base sm:text-lg font-semibold text-light-on-surface">
                {linkedProduct.name}
              </h3>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-light-on-surface-variant">
              <span className="inline-flex items-center gap-1.5 text-light-primary font-medium">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                {activeLabReport.accreditationCode || 'Belge Bekleniyor'}
              </span>
              <span>{activeLabReport.laboratory}</span>
              <span className="tabular-nums">Tarih: {activeLabReport.analysisDate}</span>
            </div>
          </div>

          <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="py-2.5 px-4 font-label text-xs font-medium text-light-on-surface-variant">
                    Parametre
                  </th>
                  <th className="py-2.5 px-4 font-label text-xs font-medium text-light-on-surface-variant">
                    Değer
                  </th>
                  <th className="py-2.5 px-4 font-label text-xs font-medium text-light-on-surface-variant">
                    Referans
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/70 text-sm">
                {(activeLabReport.metrics && activeLabReport.metrics.length > 0
                  ? activeLabReport.metrics
                  : [
                      { label: 'HMF', value: activeLabReport.hmf || '—', reference: '≤ 40 mg/kg', status: 'uygun' },
                      { label: 'Diastaz', value: activeLabReport.diastase || '—', reference: '≥ 8', status: 'uygun' },
                      { label: 'Prolin', value: activeLabReport.proline || '—', reference: '≥ 300 mg/kg', status: 'uygun' },
                      { label: 'Nem Oranı', value: activeLabReport.moisture || '—', reference: '≤ %20', status: 'uygun' },
                      { label: 'Delta C13', value: activeLabReport.deltaC13 || '—', reference: '≤ -23,5‰', status: 'uygun' },
                    ]
                ).map((m) => (
                  <tr key={m.label}>
                    <td className="py-3 px-4 text-light-on-surface">{m.label}</td>
                    <td className="py-3 px-4 font-mono text-[13px] font-medium text-light-on-surface tabular-nums">
                      {m.value}
                    </td>
                    <td className="py-3 px-4 text-xs text-light-on-surface-variant">{m.reference}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {activeLabReport.pollenSpectrum && activeLabReport.pollenSpectrum.length > 0 && (
            <div className="flex flex-col gap-3">
              <h4 className="font-title text-sm font-semibold text-light-on-surface">
                Botanik Kaynak Profili
              </h4>
              <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-3">
                {activeLabReport.pollenSpectrum.map((entry) => (
                  <div key={entry.flora} className="flex flex-col gap-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-light-on-surface">{entry.flora}</span>
                      <span className="font-mono text-light-secondary tabular-nums">
                        %{entry.sharePercent}
                      </span>
                    </div>
                    <div className="h-2 rounded-[2px] bg-light-surface-container overflow-hidden">
                      <div
                        className="h-full bg-light-primary"
                        style={{ width: `${Math.min(100, Math.max(0, entry.sharePercent))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeLabReport.summaryNote && (
            <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low p-4 text-xs sm:text-[13px] leading-[21px] text-light-on-surface-variant">
              {activeLabReport.summaryNote}
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-light-surface border-t border-light-outline-variant px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
          {safePdfUrl ? (
            <div className="flex items-center gap-2">
              <a
                href={safePdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-xs font-label font-medium hover:bg-light-primary-container"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>PDF Görüntüle</span>
              </a>
              <a
                href={safePdfUrl}
                download
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] border border-light-outline-variant text-xs font-label font-medium text-light-on-surface hover:bg-light-surface-container"
              >
                <Download className="w-3.5 h-3.5" />
                <span>İndir</span>
              </a>
            </div>
          ) : (
            <span className="text-xs text-light-on-surface-variant">
              PDF belgesi yüklendiğinde buradan indirilebilir.
            </span>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest text-xs font-label font-medium text-light-on-surface hover:bg-light-surface-container cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Yazdır</span>
          </button>
        </div>
      </div>
    </div>
  );
}
