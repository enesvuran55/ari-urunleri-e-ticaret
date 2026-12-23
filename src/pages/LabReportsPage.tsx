import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Search, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isSafeUrl, normalizeTurkish, updateDocumentMeta } from '../utils/format';

export function LabReportsPage() {
  const { labReports, products, setActiveLabReport } = useStore();
  const [query, setQuery] = useState('');

  useEffect(() => {
    updateDocumentMeta(
      'Laboratuvar Analiz Raporları | Kovan & Öz',
      'Kavanoz parti kodunuzla HMF, diastaz, prolin, nem ve Delta C13 analiz kayıtlarını sorgulayın.'
    );
  }, []);

  const filtered = useMemo(() => {
    const q = normalizeTurkish(query);
    if (!q) return labReports;
    return labReports.filter((rep) => {
      const prod = products.find((p) => p.id === rep.productId);
      const hay = normalizeTurkish(
        `${rep.batchCode} ${rep.laboratory} ${prod?.name || ''} ${prod?.region || ''}`
      );
      return hay.includes(q);
    });
  }, [labReports, products, query]);

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-10 sm:py-14">
      <div className="max-w-2xl flex flex-col gap-3 mb-8">
        <span className="inline-flex items-center gap-1.5 font-label text-xs font-medium text-light-primary">
          <ShieldCheck className="w-4 h-4" />
          Şeffaflık Arşivi
        </span>
        <h1 className="font-headline text-[30px] sm:text-[40px] leading-[1.15] font-semibold text-light-on-surface">
          Laboratuvar Analiz Raporları
        </h1>
        <p className="font-body text-sm sm:text-[15px] leading-[24px] text-light-on-surface-variant">
          Kavanoz kapağındaki parti koduyla kayıtlı analiz bilgilerini arayabilir, doğrulanmış PDF
          belgelerini görüntüleyebilir ve indirebilirsiniz.
        </p>
      </div>

      <div className="max-w-lg mb-8 relative">
        <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Parti kodu veya ürün adı ile sorgula (ör. AR-2026-112)..."
          className="w-full rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-light-primary"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-low p-10 text-center text-sm text-light-on-surface-variant">
          Aramanızla eşleşen analiz kaydı bulunamadı.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((rep) => {
            const product = products.find((p) => p.id === rep.productId);
            const safePdf = isSafeUrl(rep.pdfUrl) ? rep.pdfUrl : null;
            return (
              <article
                key={rep.id}
                className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-4 justify-between"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-light-secondary tabular-nums">
                      {rep.batchCode}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant">
                      {rep.isDemoSample ? 'Örnek Şablon' : 'Doğrulanmış'}
                    </span>
                  </div>
                  <h2 className="font-title text-base font-semibold text-light-on-surface">
                    {product?.name || rep.productId}
                  </h2>
                  <p className="text-xs text-light-on-surface-variant">{rep.laboratory}</p>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-light-outline-variant/60 text-xs">
                    <div>
                      <span className="text-light-on-surface-variant block">HMF</span>
                      <span className="font-mono text-light-on-surface">{rep.hmf || '—'}</span>
                    </div>
                    <div>
                      <span className="text-light-on-surface-variant block">Diastaz</span>
                      <span className="font-mono text-light-on-surface">{rep.diastase || '—'}</span>
                    </div>
                    <div>
                      <span className="text-light-on-surface-variant block">Prolin</span>
                      <span className="font-mono text-light-on-surface">{rep.proline || '—'}</span>
                    </div>
                    <div>
                      <span className="text-light-on-surface-variant block">Delta C13</span>
                      <span className="font-mono text-light-on-surface">{rep.deltaC13 || '—'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveLabReport(rep)}
                    className="flex-1 py-2 rounded-[4px] bg-light-primary text-light-on-primary text-xs font-label font-medium hover:bg-light-primary-container cursor-pointer"
                  >
                    Raporu İncele
                  </button>
                  {safePdf && (
                    <a
                      href={safePdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-[4px] border border-light-outline-variant text-xs font-label font-medium inline-flex items-center gap-1 hover:bg-light-surface-container"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      PDF
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
