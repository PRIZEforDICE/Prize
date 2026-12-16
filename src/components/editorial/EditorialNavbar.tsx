import { AnimatePresence, motion } from 'motion/react';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface EditorialNavbarProps {
  onLogoClick: () => void;
  onOpenStoryArchive: () => void;
  onOpenSearch: () => void;
  isArticleView?: boolean;
}

/**
 * Floating frosted translucent capsule navbar for the Editorial Blog (/blog).
 * - Smoothly slides down on mount
 * - Auto-hides upward on scroll down, reappears smoothly on scroll up
 * - Exempt from 2-tap touch rule
 */
export function EditorialNavbar({
  onLogoClick,
  onOpenStoryArchive,
  onOpenSearch,
  isArticleView = false,
}: EditorialNavbarProps) {
  const [hidden, setHidden] = useState(false);
  const [storyHovered, setStoryHovered] = useState(false);
  const lastYRef = useRef(0);

  useEffect(() => {
    lastYRef.current = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastYRef.current;

        if (y < 72) {
          setHidden(false);
        } else if (delta > 6) {
          setHidden(true);
        } else if (delta < -6) {
          setHidden(false);
        }
        lastYRef.current = y;
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -90, opacity: 0 }}
      animate={{
        y: hidden ? -110 : 0,
        opacity: hidden ? 0 : 1,
      }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-4 sm:top-5 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none"
    >
      <nav
        aria-label="Editorial Blog Navigation"
        className="pointer-events-auto max-w-[1160px] mx-auto h-13 sm:h-[56px] px-4 sm:px-6 rounded-full border border-black/[0.06] bg-white/70 backdrop-blur-xl shadow-[0_6px_28px_rgba(17,17,17,0.05)] flex items-center justify-between gap-4"
      >
        {/* Left: Transparent PRIZE FOR DICE Logo + single link THE STORY */}
        <div className="flex items-center gap-5 sm:gap-8 min-w-0">
          <button
            type="button"
            onClick={onLogoClick}
            title={isArticleView ? 'กลับสู่หน้า BLOG' : 'กลับสู่หน้าหลัก PRIZE FOR DICE'}
            className="shrink-0 flex items-center focus:outline-none cursor-pointer group"
          >
            <img
              src="/assets/aistudio/PRIZEFORDICE_NEWLOGO_BK-Photoroom_d3984671.png"
              alt="PRIZE FOR DICE"
              className="h-7 sm:h-[30px] w-auto object-contain bg-transparent mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>

          <button
            type="button"
            onClick={onOpenStoryArchive}
            onMouseEnter={() => setStoryHovered(true)}
            onMouseLeave={() => setStoryHovered(false)}
            className="relative py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#27272A] transition-colors duration-200 hover:text-[#7C3AED] cursor-pointer focus:outline-none"
          >
            <AnimatePresence>
              {storyHovered && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.25 }}
                  className="pointer-events-none absolute -inset-x-3 -inset-y-1 rounded-full blur-md"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(168,85,247,0.34) 0%, rgba(124,58,237,0) 72%)',
                  }}
                />
              )}
            </AnimatePresence>
            <span className="relative z-10">THE STORY</span>
            <span
              className={`pointer-events-none absolute left-1/2 bottom-0 h-[1.5px] -translate-x-1/2 bg-[#7C3AED] transition-all duration-300 ease-out ${
                storyHovered ? 'w-full' : 'w-0'
              }`}
            />
          </button>
        </div>

        {/* Right: Social Icons (X, Facebook, Instagram) + Search Magnifier */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <a
            href="https://twitter.com/DICE_SONRAY"
            target="_blank"
            rel="noreferrer"
            aria-label="X (Twitter)"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#111111]/75 hover:text-[#7C3AED] hover:bg-[#7C3AED]/8 transition-colors duration-200"
          >
            <svg viewBox="0 0 24 24" className="w-[14px] h-[14px]" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>

          <a
            href="https://www.facebook.com/DICE.SONRAY"
            target="_blank"
            rel="noreferrer"
            aria-label="Facebook"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#111111]/75 hover:text-[#7C3AED] hover:bg-[#7C3AED]/8 transition-colors duration-200"
          >
            <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="currentColor" aria-hidden="true">
              <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
            </svg>
          </a>

          <a
            href="https://www.instagram.com/dice.sonray"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#111111]/75 hover:text-[#7C3AED] hover:bg-[#7C3AED]/8 transition-colors duration-200"
          >
            <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
          </a>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="ค้นหาบทความในคลัง Archive"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#111111]/85 hover:text-[#7C3AED] hover:bg-[#7C3AED]/10 transition-colors duration-200 cursor-pointer"
          >
            <Search className="w-[15px] h-[15px]" strokeWidth={2.1} />
          </button>
        </div>
      </nav>
    </motion.header>
  );
}
