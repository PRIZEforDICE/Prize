import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef } from 'react';
import { FourPointStar } from './EditorialArtwork';

/**
 * Full-screen (100svh) background-free scroll-expanding typography showcase at the bottom of /blog:
 * - Strictly transparent background (no box, card, border, or gradient fill)
 * - Top: rotating 4-point purple stars flanking bold "www.prizefordice.com"
 * - Center: Prompt 800, strictly 1 line per phrase via responsive clamp():
 *   Line 1: "7 8 9 LET'S ROLL" (#111111)
 *   Line 2: "สวัสดีครับพวกเรา " (#111111) + "DICE" (#7C3AED)
 * - No extra subtext or buttons below
 */
export function EditorialBottomBanner() {
  const containerRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'center center'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 22,
    mass: 0.7,
  });

  const scale = useTransform(smoothProgress, [0, 1], [0.82, 1]);
  const opacity = useTransform(smoothProgress, [0, 0.35, 1], [0.22, 0.75, 1]);
  const y = useTransform(smoothProgress, [0, 1], [36, 0]);

  return (
    <section
      ref={containerRef}
      aria-label="PRIZE FOR DICE Brand Showcase"
      className="min-h-[100svh] w-full bg-transparent flex items-center justify-center px-3 sm:px-6 overflow-hidden select-none"
    >
      <motion.div
        style={{ scale, opacity, y }}
        className="w-full max-w-[1260px] mx-auto text-center flex flex-col items-center justify-center bg-transparent"
      >
        <div className="mb-5 sm:mb-8 inline-flex items-center gap-3 sm:gap-4">
          <FourPointStar size={20} color="#7C3AED" className="pfd-star-cw w-4 h-4 sm:w-5 sm:h-5" />
          <span className="font-bold text-sm sm:text-lg tracking-[0.04em] text-[#111111]">
            www.prizefordice.com
          </span>
          <FourPointStar size={20} color="#7C3AED" className="pfd-star-ccw w-4 h-4 sm:w-5 sm:h-5" />
        </div>

        <h2 className="font-extrabold text-[#111111] tracking-[-0.03em] leading-[1.08] whitespace-nowrap text-[clamp(2.05rem,8.8vw,6.85rem)]">
          7 8 9 LET&apos;S ROLL
        </h2>

        <p className="mt-1 sm:mt-2 font-extrabold text-[#111111] tracking-[-0.025em] leading-[1.12] whitespace-nowrap text-[clamp(1.65rem,7.2vw,5.75rem)]">
          สวัสดีครับพวกเรา <span className="text-[#7C3AED]">DICE</span>
        </p>
      </motion.div>
    </section>
  );
}

interface EditorialFooterProps {
  onNavigateMainSite: () => void;
  onOpenSearch: () => void;
  onOpenAdmin: () => void;
}

/**
 * Clean minimal footer for the /blog editorial page.
 * Retains secret 5-tap admin access on the copyright line.
 */
export function EditorialFooter({
  onNavigateMainSite,
  onOpenSearch,
  onOpenAdmin,
}: EditorialFooterProps) {
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  const handleCopyrightTap = () => {
    tapCountRef.current += 1;
    if (tapTimerRef.current !== null) {
      window.clearTimeout(tapTimerRef.current);
    }
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      onOpenAdmin();
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 1800);
  };

  return (
    <footer className="w-full border-t border-black/[0.08] bg-white">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-[#71717A]">
        <button
          type="button"
          onClick={handleCopyrightTap}
          className="text-left text-[#71717A] hover:text-[#111111] transition-colors cursor-default select-none"
        >
          © 2013-2026 PRIZE FOR DICE. All rights reserved.
        </button>

        <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-7 font-medium text-[#111111]">
          <button
            type="button"
            onClick={onNavigateMainSite}
            className="hover:text-[#7C3AED] transition-colors cursor-pointer"
          >
            Main Website
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            className="hover:text-[#7C3AED] transition-colors cursor-pointer"
          >
            Archive Search
          </button>
          <a
            href="https://twitter.com/DICE_SONRAY"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#7C3AED] transition-colors"
          >
            X (Twitter)
          </a>
          <a
            href="https://www.facebook.com/DICE.SONRAY"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#7C3AED] transition-colors"
          >
            Facebook
          </a>
          <a
            href="https://www.instagram.com/dice.sonray"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#7C3AED] transition-colors"
          >
            Instagram
          </a>
        </div>
      </div>
    </footer>
  );
}
