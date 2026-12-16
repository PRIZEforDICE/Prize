import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { PointerEvent, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { HeroBannerItem } from '../types/cms';
import {
  resolveAppAssetUrl,
  resolveOptimizedImageSrcSet,
  resolveOptimizedImageUrl,
} from '../utils/assetUrl';
import { isSafeHttpOrRelativeUrl, isVideoMediaUrl } from './SmartMedia';

interface HeroBannerProps {
  banners: HeroBannerItem[];
  onNavigateInternal?: (path: string) => void;
}

const AUTO_SLIDE_INTERVAL_MS = 5500;

export function HeroBanner({ banners, onNavigateInternal }: HeroBannerProps) {
  const { isEn } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);
  const activePointerId = useRef<number | null>(null);
  const didSwipe = useRef(false);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    if (banners.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setActiveIndex((prev) => (prev + 1) % banners.length);
    }, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [banners.length, isPaused]);

  const safeIndex = banners.length > 0 ? activeIndex % banners.length : 0;

  useEffect(() => {
    banners.forEach((banner, idx) => {
      const video = videoRefs.current[banner.id];
      if (!video) return;
      if (idx === safeIndex) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [banners, safeIndex]);

  if (banners.length === 0) {
    return null;
  }

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % banners.length);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) {
      activePointerId.current = null;
      pointerStartX.current = null;
      pointerStartY.current = null;
      return;
    }
    activePointerId.current = e.pointerId;
    pointerStartX.current = e.clientX;
    pointerStartY.current = e.clientY;
    didSwipe.current = false;
  };

  const resetBannerPointer = () => {
    activePointerId.current = null;
    pointerStartX.current = null;
    pointerStartY.current = null;
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (
      activePointerId.current !== e.pointerId ||
      pointerStartX.current === null ||
      pointerStartY.current === null ||
      banners.length <= 1
    ) {
      resetBannerPointer();
      return;
    }
    const deltaX = e.clientX - pointerStartX.current;
    const deltaY = e.clientY - pointerStartY.current;
    resetBannerPointer();
    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      didSwipe.current = true;
      if (deltaX < 0) handleNext();
      else handlePrev();
    }
  };

  return (
    <section
      id="top"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="relative w-full h-[100svh] min-h-[520px] max-h-[1080px] overflow-hidden bg-[#120D22] select-none touch-pan-y"
    >
      <h1 className="sr-only">
        PRIZE FOR DICE — รวมข่าวสาร ตารางงาน และข้อมูลวง DICE (SONRAY MUSIC) โดยแฟนคลับ
      </h1>

      {/* Edge-to-Edge Responsive Full-Screen Slide Track */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={resetBannerPointer}
        className="relative w-full h-full overflow-hidden"
      >
        <motion.div
          animate={{ x: `-${safeIndex * 100}%` }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          style={{ willChange: 'transform' }}
          className="flex w-full h-full"
        >
          {banners.map((banner, idx) => {
            const isExternal = banner.linkUrl.startsWith('http');
            const safeHref = isSafeHttpOrRelativeUrl(banner.linkUrl) ? banner.linkUrl : '/';
            const isVideo = isVideoMediaUrl(banner.image);
            const isCurrent = idx === safeIndex;
            const shouldAttachVideo = isCurrent;
            const directUrl = resolveAppAssetUrl(banner.image);
            const fastBannerUrl = resolveOptimizedImageUrl(banner.image, 1600);
            const bannerSrcSet = resolveOptimizedImageSrcSet(banner.image, 1600);

            return (
              <a
                key={banner.id}
                href={safeHref}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                tabIndex={isCurrent ? 0 : -1}
                aria-hidden={!isCurrent}
                aria-label={banner.imageAlt}
                onClick={(e) => {
                  if (didSwipe.current) {
                    e.preventDefault();
                    didSwipe.current = false;
                    return;
                  }
                  if (!isExternal && onNavigateInternal) {
                    e.preventDefault();
                    onNavigateInternal(safeHref);
                  }
                }}
                className="relative w-full h-full shrink-0 block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6D4AFF]"
              >
                {isVideo ? (
                  <video
                    ref={(el) => {
                      videoRefs.current[banner.id] = el;
                    }}
                    src={shouldAttachVideo ? directUrl : undefined}
                    aria-label={banner.imageAlt}
                    muted
                    autoPlay={isCurrent}
                    loop
                    playsInline
                    preload={isCurrent ? 'metadata' : 'none'}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.012]"
                  />
                ) : (
                  <img
                    src={fastBannerUrl}
                    srcSet={bannerSrcSet}
                    sizes={bannerSrcSet ? '100vw' : undefined}
                    alt={banner.imageAlt}
                    referrerPolicy="no-referrer"
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    fetchPriority={idx === 0 ? 'high' : 'low'}
                    decoding="async"
                    draggable={false}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.dataset.fallbackApplied !== '1' && directUrl && img.src !== directUrl) {
                        img.dataset.fallbackApplied = '1';
                        img.removeAttribute('srcset');
                        img.src = directUrl;
                      }
                    }}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.012]"
                  />
                )}
              </a>
            );
          })}
        </motion.div>

        {/* Subtle Top & Bottom Scrims for Floating Pill Navbar & Slide Controls Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 sm:h-40 bg-gradient-to-b from-black/45 via-black/15 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-36 sm:h-44 bg-gradient-to-t from-black/55 via-black/20 to-transparent"
        />
      </div>

      {/* Overlay Glass Slide Controls */}
      {banners.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 sm:bottom-7 z-20 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <span className="pointer-events-auto inline-flex items-center px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/15 text-xs font-medium text-white/90 tabular-nums">
              {String(safeIndex + 1).padStart(2, '0')} / {String(banners.length).padStart(2, '0')}
            </span>

            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/15">
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={
                  isEn
                    ? isPaused
                      ? 'Resume auto-slide'
                      : 'Pause auto-slide'
                    : isPaused
                      ? 'เล่นสไลด์อัตโนมัติ'
                      : 'หยุดสไลด์ชั่วคราว'
                }
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label={isEn ? 'Previous banner' : 'แบนเนอร์ก่อนหน้า'}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 px-1">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={isEn ? `Select banner ${idx + 1}` : `เลือกแบนเนอร์ ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-[width,background-color,box-shadow] duration-300 cursor-pointer ${
                      idx === safeIndex
                        ? 'w-7 bg-white shadow-[0_0_10px_rgba(255,255,255,0.65)]'
                        : 'w-1.5 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleNext}
                aria-label={isEn ? 'Next banner' : 'แบนเนอร์ถัดไป'}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
