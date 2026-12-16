import { ArrowRight } from 'lucide-react';
import {
  motion,
  MotionValue,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useTouchBlockPreview } from '../../hooks/useTouchBlockPreview';
import { NewsItem } from '../../types/cms';
import { AlwaysBrushSvg, DiceGeometricSvg, FourPointStar } from './EditorialArtwork';
import { SmoothImage } from './SmoothImage';

interface EditorialMarqueeGridProps {
  articles: NewsItem[];
  onSelectArticle: (article: NewsItem) => void;
  onViewAll: () => void;
}

const REPEAT_COUNT = 5;
const REPEAT_INDICES = Array.from({ length: REPEAT_COUNT }, (_, i) => i);

interface BottomTrackRowProps {
  xMotion: MotionValue<number>;
  starRotate: MotionValue<number>;
  outlineOnly?: boolean;
  measureRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Shared render for the bottom ALWAYS FOR DICE marquee row.
 * Rendered twice so the top edge of the left featured card shows a 100%-synced
 * crisp semi-transparent white vector outline (`non-scaling-stroke`) directly over the photo.
 */
function BottomTrackRow({
  xMotion,
  starRotate,
  outlineOnly = false,
  measureRef,
}: BottomTrackRowProps) {
  return (
    <motion.div
      style={{ x: xMotion }}
      className="flex items-center whitespace-nowrap will-change-transform select-none"
    >
      {REPEAT_INDICES.map((idx) => (
        <div
          key={idx}
          ref={idx === 0 ? measureRef : undefined}
          className="flex items-center gap-7 sm:gap-11 pr-7 sm:pr-11 shrink-0"
        >
          {/* Strict single-baseline lock: ALWAYS is 154% cap-height and shifted down +34.8% of its own height so A-L-W-A-S sit dead flush with FOR + DICE while Y's loop hangs freely below */}
          <div className="inline-flex items-end gap-4 sm:gap-6">
            <AlwaysBrushSvg
              outlineOnly={outlineOnly}
              color="#111111"
              className="h-[clamp(4.4rem,9.1vw,8.3rem)] w-auto translate-y-[34.8%]"
            />

            <span
              className={`font-condensed-italic uppercase tracking-[-0.02em] leading-[0.79] text-[clamp(3.25rem,6.75vw,6.15rem)] ${
                outlineOnly ? 'text-transparent' : 'text-[#111111]'
              }`}
              style={
                outlineOnly
                  ? {
                      WebkitTextStroke: '1.15px rgba(255,255,255,0.78)',
                    }
                  : undefined
              }
            >
              FOR
            </span>

            <DiceGeometricSvg
              outlineOnly={outlineOnly}
              color="#7C3AED"
              className="h-[clamp(2.9rem,6.0vw,5.45rem)] w-auto translate-y-[3%]"
            />
          </div>

          <motion.span
            style={{ rotate: starRotate }}
            className="inline-flex items-center justify-center shrink-0 translate-y-[6%]"
          >
            <FourPointStar
              size={22}
              outlineOnly={outlineOnly}
              color="#A855F7"
              className="w-4 h-4 sm:w-5 sm:h-5"
            />
          </motion.span>
        </div>
      ))}
    </motion.div>
  );
}

/**
 * Top section of /blog matching the magazine reference layout:
 * - Large muted gray "PRIZE FOR DICE" top marquee row (slower)
 * - Huge high-contrast "ALWAYS FOR DICE" bottom marquee row with strict single-baseline alignment
 * - Left featured card rises higher into the bottom ~26% of ALWAYS FOR DICE with 100%-synced white vector outlines
 * - Right column of 5 thin-divider stories starts cleanly below the marquee + left-aligned "View all ->"
 */
export function EditorialMarqueeGrid({
  articles,
  onSelectArticle,
  onViewAll,
}: EditorialMarqueeGridProps) {
  const { isArmed, handleBlockAction } = useTouchBlockPreview('editorial-blog-grid');

  const topGroupRef = useRef<HTMLDivElement | null>(null);
  const bottomGroupRef = useRef<HTMLDivElement | null>(null);
  const topWidthRef = useRef(0);
  const bottomWidthRef = useRef(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const bottomBandRef = useRef<HTMLDivElement | null>(null);
  const featuredCardRef = useRef<HTMLElement | null>(null);

  const [overlapOffset, setOverlapOffset] = useState<{ left: number; top: number }>({
    left: 0,
    top: -40,
  });

  const xTop = useMotionValue(0);
  const xBottom = useMotionValue(0);
  const starAngle = useMotionValue(0);

  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 42,
    stiffness: 280,
    mass: 0.7,
  });

  useEffect(() => {
    const syncMeasurements = () => {
      if (topGroupRef.current) {
        topWidthRef.current = topGroupRef.current.getBoundingClientRect().width;
      }
      if (bottomGroupRef.current) {
        bottomWidthRef.current = bottomGroupRef.current.getBoundingClientRect().width;
      }
      if (bottomBandRef.current && featuredCardRef.current) {
        const bandRect = bottomBandRef.current.getBoundingClientRect();
        const cardRect = featuredCardRef.current.getBoundingClientRect();
        setOverlapOffset({
          left: bandRect.left - cardRect.left,
          top: bandRect.top - cardRect.top,
        });
      }
    };

    syncMeasurements();
    const ro = new ResizeObserver(() => syncMeasurements());
    if (stageRef.current) ro.observe(stageRef.current);
    if (bottomBandRef.current) ro.observe(bottomBandRef.current);
    if (featuredCardRef.current) ro.observe(featuredCardRef.current);
    window.addEventListener('resize', syncMeasurements);

    const fontReady = (document as Document & { fonts?: { ready?: Promise<unknown> } }).fonts?.ready;
    if (fontReady) {
      void fontReady.then(syncMeasurements).catch(() => {});
    }

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncMeasurements);
    };
  }, []);

  useAnimationFrame((_, delta) => {
    const dt = Math.min(delta, 48) / 1000;
    const vel = smoothVelocity.get();

    const topBase = 24;
    const bottomBase = 52;

    const velFactor = vel * 0.24;
    const deltaTop = (topBase + velFactor * 0.65) * dt;
    const deltaBottom = (bottomBase + velFactor) * dt;

    const tw = topWidthRef.current;
    const bw = bottomWidthRef.current;

    if (tw > 10) {
      let nextTop = xTop.get() + deltaTop;
      while (nextTop > 0) nextTop -= tw;
      while (nextTop <= -tw) nextTop += tw;
      xTop.set(nextTop);
    }

    if (bw > 10) {
      let nextBottom = xBottom.get() + deltaBottom;
      while (nextBottom > 0) nextBottom -= bw;
      while (nextBottom <= -bw) nextBottom += bw;
      xBottom.set(nextBottom);
    }

    starAngle.set((starAngle.get() + dt * 22) % 360);
  });

  const topStarRotate = useTransform(starAngle, (deg) => deg * 0.85);

  const featured = articles[0];
  const secondaryLeft = articles.slice(1, 3);
  const rightList = articles.slice(3, 8);

  const getAuthorInitial = (item: NewsItem) =>
    (item.authorInitial || item.author?.[0] || 'D').toUpperCase();

  return (
    <section
      ref={stageRef}
      aria-label="PRIZE FOR DICE Editorial Archive"
      className="relative w-full pt-24 sm:pt-28 pb-10 sm:pb-14 overflow-x-clip"
    >
      {/* Dual-Row Transparent Marquee Header */}
      <div className="relative w-full select-none pointer-events-none">
        {/* Top Row: Large soft-gray PRIZE FOR DICE separated by small rotating purple star */}
        <div className="overflow-hidden py-1 sm:py-1.5">
          <motion.div style={{ x: xTop }} className="flex items-center whitespace-nowrap will-change-transform">
            {REPEAT_INDICES.map((idx) => (
              <div
                key={idx}
                ref={idx === 0 ? topGroupRef : undefined}
                className="flex items-center gap-6 sm:gap-9 pr-6 sm:pr-9 shrink-0"
              >
                <span className="text-[clamp(1.35rem,2.75vw,2.45rem)] font-light uppercase tracking-[0.2em] leading-none text-[#71717A]">
                  PRIZE FOR DICE
                </span>
                <motion.span style={{ rotate: topStarRotate }} className="inline-flex shrink-0">
                  <FourPointStar size={16} color="#A855F7" className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-85" />
                </motion.span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Bottom Row: Hero-scale ALWAYS FOR DICE overlapped along its lower edge by the left featured card */}
        <div ref={bottomBandRef} className="overflow-x-clip overflow-y-visible pt-1 pb-5 sm:pb-8">
          <BottomTrackRow xMotion={xBottom} starRotate={starAngle} measureRef={bottomGroupRef} />
        </div>
      </div>

      {/* Main 2-Column Editorial Blog Grid: Left column overlaps into bottom edge of ALWAYS FOR DICE; Right column sits neatly underneath */}
      <div className="relative z-10 max-w-[1160px] mx-auto px-4 sm:px-6 -mt-6 sm:-mt-10 lg:-mt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
          {/* LEFT COLUMN (7 cols): 1 Large Featured Card rising into marquee + 2 Secondary Cards */}
          <div className="lg:col-span-7 space-y-5">
            {featured && (
              <motion.article
                ref={featuredCardRef}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                data-pfd-block={featured.id}
                data-touch-armed={isArmed(featured.id) ? 'true' : undefined}
                tabIndex={0}
                role="button"
                aria-label={featured.title}
                onClick={(e) => handleBlockAction(featured.id, () => onSelectArticle(featured), e)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleBlockAction(featured.id, () => onSelectArticle(featured), e);
                  }
                }}
                className="group relative rounded-2xl overflow-hidden bg-[#111111] aspect-[4/3] sm:aspect-[16/11] cursor-pointer shadow-[0_14px_40px_rgba(17,17,17,0.08)] focus:outline-none"
              >
                <SmoothImage
                  src={featured.coverImage}
                  alt={featured.title}
                  loading="eager"
                  fallbackTitle={featured.title}
                  fallbackTag={featured.storyLabel || 'THE STORY'}
                  containerClassName="w-full h-full"
                  className="pfd-card-image w-full h-full object-cover"
                />

                {/* 100%-Synced White Outline Overlay over top portion of featured card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden z-20"
                >
                  <div
                    style={{
                      transform: `translate3d(${overlapOffset.left}px, ${overlapOffset.top}px, 0)`,
                      width: '100vw',
                    }}
                    className="pt-1 pb-5 sm:pb-8"
                  >
                    <BottomTrackRow xMotion={xBottom} starRotate={starAngle} outlineOnly />
                  </div>
                </div>

                {/* Bottom dark contrast scrim */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/90 via-black/35 to-black/15"
                />

                <div className="relative z-30 h-full flex flex-col justify-end p-5 sm:p-7">
                  <h2 className="text-xl sm:text-[26px] font-bold text-white leading-[1.35] tracking-tight">
                    <span className="pfd-card-title">{featured.title}</span>
                  </h2>

                  <div className="mt-3.5 flex items-start gap-2.5 text-xs text-white/85">
                    <span className="w-6 h-6 rounded-full bg-white/18 border border-white/25 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                      {getAuthorInitial(featured)}
                    </span>
                    <div className="leading-tight space-y-0.5">
                      <p className="font-semibold text-white">{featured.author}</p>
                      <p className="text-[11px] text-white/65">{featured.displayDate}</p>
                    </div>
                  </div>
                </div>
              </motion.article>
            )}

            {/* 2 Secondary Cards Side-by-Side Below Featured Card */}
            {secondaryLeft.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {secondaryLeft.map((item, idx) => (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.08 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                    data-pfd-block={item.id}
                    data-touch-armed={isArmed(item.id) ? 'true' : undefined}
                    tabIndex={0}
                    role="button"
                    aria-label={item.title}
                    onClick={(e) => handleBlockAction(item.id, () => onSelectArticle(item), e)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleBlockAction(item.id, () => onSelectArticle(item), e);
                      }
                    }}
                    className="group relative rounded-2xl overflow-hidden bg-[#111111] aspect-[4/3] cursor-pointer shadow-[0_10px_28px_rgba(17,17,17,0.06)] focus:outline-none"
                  >
                    <SmoothImage
                      src={item.coverImage}
                      alt={item.title}
                      loading="eager"
                      fallbackTitle={item.title}
                      fallbackTag={item.storyLabel || 'THE STORY'}
                      containerClassName="w-full h-full"
                      className="pfd-card-image w-full h-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"
                    />
                    <div className="relative z-10 h-full flex flex-col justify-end p-4 sm:p-5">
                      <h3 className="text-[15px] sm:text-base font-bold text-white leading-[1.4]">
                        <span className="pfd-card-title">{item.title}</span>
                      </h3>
                      <div className="mt-2.5 flex items-center gap-2 text-[11px] text-white/80">
                        <span className="w-4 h-4 rounded-full bg-white/18 border border-white/25 text-white text-[9px] font-bold inline-flex items-center justify-center">
                          {getAuthorInitial(item)}
                        </span>
                        <span className="font-medium text-white/90">{item.author}</span>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (5 cols): Starts cleanly below the marquee + 5 thin-divider rows + plain "View all ->" */}
          <div className="lg:col-span-5 lg:pt-14">
            <div className="divide-y divide-black/[0.08] border-b border-black/[0.08]">
              {rightList.map((item, idx) => (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, delay: 0.1 + idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  data-pfd-block={item.id}
                  data-touch-armed={isArmed(item.id) ? 'true' : undefined}
                  tabIndex={0}
                  role="button"
                  aria-label={item.title}
                  onClick={(e) => handleBlockAction(item.id, () => onSelectArticle(item), e)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleBlockAction(item.id, () => onSelectArticle(item), e);
                    }
                  }}
                  className="group py-4 sm:py-5 first:pt-2 flex items-center justify-between gap-4 cursor-pointer focus:outline-none"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <h3 className="text-sm sm:text-[15px] font-medium text-[#111111] leading-[1.45]">
                      <span className="pfd-card-title">{item.title}</span>
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#71717A]">
                      <span className="w-4 h-4 rounded-full bg-[#111111] text-white text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                        {getAuthorInitial(item)}
                      </span>
                      <span className="font-normal text-[#71717A]">{item.author}</span>
                    </div>
                  </div>

                  <div className="w-24 h-[68px] sm:w-[116px] sm:h-[78px] rounded-xl overflow-hidden shrink-0 bg-[#F4F3F7]">
                    <SmoothImage
                      src={item.coverImage}
                      alt={item.title}
                      loading="eager"
                      fallbackTitle={item.title}
                      fallbackTag={item.storyLabel || 'THE STORY'}
                      containerClassName="w-full h-full"
                      className="pfd-card-image w-full h-full object-cover"
                    />
                  </div>
                </motion.article>
              ))}
            </div>

            <div className="pt-4 flex justify-start">
              <button
                type="button"
                onClick={onViewAll}
                className="group inline-flex items-center gap-1.5 py-1 text-xs sm:text-sm font-semibold text-[#111111] hover:text-[#7C3AED] transition-colors duration-200 cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
