import { useEffect } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { FOREST_REGION_IMAGE_URL, STORY_IMAGE_URL } from '../services/seedData';
import { updateDocumentMeta } from '../utils/format';

export function StoryPage() {
  const { settings, regions } = useStore();

  useEffect(() => {
    updateDocumentMeta('Hikâyemiz | Kovan & Öz', settings.storyBody);
  }, [settings.storyBody]);

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-12 sm:py-16 flex flex-col gap-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 flex flex-col gap-5">
          <h1 className="font-headline text-[32px] sm:text-[42px] leading-[1.15] font-semibold text-light-on-surface text-balance">
            {settings.storyTitle}
          </h1>
          <p className="font-body text-base leading-[28px] text-light-on-surface-variant">
            {settings.storyBody}
          </p>
          <p className="font-body text-sm leading-[24px] text-light-on-surface-variant">
            Her kavanozda üretim yöresi, hasat yılı ve parti numarası açıkça belirtilir. Isıl işlem
            uygulamadan dolum yapıyor, arıların ve ekosistemin sürdürülebilirliğini önceliklendiriyoruz.
          </p>
        </div>
        <div className="lg:col-span-6">
          <div className="rounded-[4px] border border-light-outline-variant overflow-hidden">
            <SafeImage src={STORY_IMAGE_URL} alt="Anadolu yayla arıcılığı" className="w-full aspect-[16/10] object-cover" />
          </div>
        </div>
      </div>

      <div className="rounded-[4px] border border-light-outline-variant overflow-hidden">
        <SafeImage src={FOREST_REGION_IMAGE_URL} alt="Kırklareli Longoz ormanları" className="w-full h-64 sm:h-80 object-cover" />
      </div>

      <div className="flex flex-col gap-6">
        <h2 className="font-headline text-[28px] font-semibold text-light-on-surface">
          Çalıştığımız Coğrafyalar
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {regions.map((region) => (
            <article key={region.id} className="rounded-[4px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-2">
              <span className="font-mono text-xs text-light-secondary tabular-nums">{region.altitude} · {region.harvestPeriod}</span>
              <h3 className="font-title text-base font-semibold text-light-on-surface">{region.name}</h3>
              <p className="text-xs sm:text-sm text-light-on-surface-variant">{region.story}</p>
              <p className="text-xs text-light-primary pt-2 border-t border-light-outline-variant/60">
                Flora: {region.flora}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
