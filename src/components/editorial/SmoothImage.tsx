import { useEffect, useState } from 'react';

interface SmoothImageProps {
  src?: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  loading?: 'eager' | 'lazy';
  fallbackTitle?: string;
  fallbackTag?: string;
}

const DEFAULT_EDITORIAL_COVER = '/src/assets/images/hero_concert_stage_1795877648971.jpg';

/**
 * Editorial smooth image loader with gentle opacity reveal and resilient local fallback.
 * Prevents broken image placeholders across mobile and desktop viewports.
 */
export function SmoothImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = '',
  loading = 'lazy',
  fallbackTitle = 'PRIZE FOR DICE',
  fallbackTag = 'THE STORY',
}: SmoothImageProps) {
  const normalizedSrc = (src || '').trim() || DEFAULT_EDITORIAL_COVER;
  const [resolvedSrc, setResolvedSrc] = useState(normalizedSrc);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setResolvedSrc((src || '').trim() || DEFAULT_EDITORIAL_COVER);
    setLoaded(false);
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#2B1B4D] via-[#4C1D95] to-[#111111] flex flex-col justify-end p-5 ${containerClassName}`}
      >
        <div
          className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 rounded-full opacity-30"
          style={{
            background: 'radial-gradient(circle, #A855F7 0%, transparent 70%)',
          }}
        />
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-purple-200">
          {fallbackTag}
        </span>
        <p className="text-sm font-semibold text-white line-clamp-2 mt-1">
          {fallbackTitle}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F4F3F7] ${containerClassName}`}>
      <img
        src={resolvedSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (resolvedSrc !== DEFAULT_EDITORIAL_COVER) {
            setResolvedSrc(DEFAULT_EDITORIAL_COVER);
          } else {
            setFailed(true);
          }
        }}
        className={`${className} transition-opacity duration-500 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
