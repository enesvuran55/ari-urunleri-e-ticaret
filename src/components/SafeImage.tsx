import { useState } from 'react';
import { Hexagon } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSubtitle,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-light-surface-container-low via-light-surface-variant/60 to-light-surface-container p-6 text-center ${className}`}
      >
        <Hexagon className="h-9 w-9 text-light-primary/60 mb-3" strokeWidth={1.25} aria-hidden="true" />
        <p className="font-headline text-base text-light-on-surface max-w-[24ch]">
          {fallbackTitle || alt}
        </p>
        {fallbackSubtitle && (
          <p className="mt-1 font-label text-xs text-light-on-surface-variant">
            {fallbackSubtitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
