import { ArrowLeft, Check, Share2 } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useRef, useState } from 'react';
import { useTouchBlockPreview } from '../../hooks/useTouchBlockPreview';
import { NewsItem } from '../../types/cms';
import { SmoothImage } from './SmoothImage';

interface EditorialArticleReaderProps {
  article: NewsItem;
  allArticles: NewsItem[];
  onBack: () => void;
  onSelectArticle: (article: NewsItem) => void;
}

/**
 * Full-page Editorial Article Reader (/blog?article=<id>):
 * Matches the video transition & hero layout:
 * - Smooth atmospheric purple-slate fade-in revealing cover hero & giant watermark behind title
 * - Category pill badge ("THE STORY"), centered headline, centered author avatar/name above date • readTime
 * - Scroll-up fade on hero header copy, crisp mouse icon bottom-center, "<- กลับหน้าหลัก" bottom-left, circular share bottom-right
 */
export function EditorialArticleReader({
  article,
  allArticles,
  onBack,
  onSelectArticle,
}: EditorialArticleReaderProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [copiedToast, setCopiedToast] = useState(false);

  const { isArmed, handleBlockAction } = useTouchBlockPreview(`article-reader-${article.id}`);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const heroMetaOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);
  const heroMetaY = useTransform(scrollYProgress, [0, 0.55], [0, -48]);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);

  const recommendations = allArticles.filter((a) => a.id !== article.id).slice(0, 3);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const nav = navigator as Navigator & {
      share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>;
    };
    try {
      if (typeof nav.share === 'function') {
        await nav.share({
          title: article.title,
          text: article.description,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // Fallback to clipboard when share dialog cancelled or unavailable
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedToast(true);
      window.setTimeout(() => setCopiedToast(false), 2400);
    } catch {
      setCopiedToast(true);
      window.setTimeout(() => setCopiedToast(false), 2400);
    }
  };

  const scrollToBody = () => {
    contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const getInitial = (item: NewsItem) =>
    (item.authorInitial || item.author?.[0] || 'D').toUpperCase();

  return (
    <motion.article
      key={article.id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="w-full bg-white text-[#111111]"
    >
      {/* 1. Full-Screen 100svh Editorial Cover Hero */}
      <section
        ref={heroRef}
        className="relative min-h-[100svh] w-full overflow-hidden bg-gradient-to-br from-[#352C4E] via-[#201B2E] to-[#111111] flex flex-col justify-center items-center px-4 sm:px-8 pt-24 pb-24"
      >
        <motion.div
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          style={{ scale: heroImageScale }}
          className="absolute inset-0"
        >
          <SmoothImage
            src={article.coverImage}
            alt={article.title}
            loading="eager"
            fallbackTitle={article.title}
            fallbackTag={article.storyLabel || 'THE STORY'}
            containerClassName="w-full h-full bg-transparent"
            className="w-full h-full object-cover"
          />
        </motion.div>

        {/* Soft contrast scrim matching the video's moody purple-charcoal depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/38 via-black/42 to-black/78"
        />

        {/* Subtle Giant Watermark Typography Behind Headline */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
        >
          <span className="font-extrabold uppercase tracking-[-0.04em] whitespace-nowrap text-white/[0.08] text-[clamp(4.5rem,18vw,16rem)]">
            {article.watermarkText || 'DICE STORY'}
          </span>
        </motion.div>

        {/* Center Editorial Headline + Metadata */}
        <motion.div
          style={{ opacity: heroMetaOpacity, y: heroMetaY }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-20 max-w-4xl mx-auto text-center space-y-4 sm:space-y-5"
        >
          <div>
            <span className="inline-flex items-center px-3 py-1 rounded bg-black/40 backdrop-blur-sm border border-white/15 text-white/90 text-[10px] font-semibold uppercase tracking-[0.22em]">
              {article.storyLabel || 'THE STORY'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-bold text-white leading-[1.3] tracking-tight">
            {article.title}
          </h1>

          <div className="pt-1 flex flex-col items-center justify-center gap-1.5 text-xs sm:text-sm text-white/85">
            <div className="inline-flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-white text-[#111111] text-[11px] font-bold inline-flex items-center justify-center">
                {getInitial(article)}
              </span>
              <span className="font-semibold text-white">{article.author}</span>
            </div>
            <div className="text-[11px] sm:text-xs text-white/65">
              <span>{article.displayDate}</span>
              <span className="mx-2">•</span>
              <span>{article.readTime}</span>
            </div>
          </div>
        </motion.div>

        {/* Bottom-Left: Back to Main Blog Button */}
        <button
          type="button"
          onClick={onBack}
          className="absolute left-4 sm:left-8 bottom-6 sm:bottom-8 z-30 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/12 hover:bg-white/22 backdrop-blur-md border border-white/20 text-white text-xs font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>กลับหน้าหลัก</span>
        </button>

        {/* Bottom-Center: Mouse Scroll Down Icon */}
        <button
          type="button"
          onClick={scrollToBody}
          aria-label="เลื่อนลงเพื่ออ่านบทความ"
          className="hidden sm:flex items-center justify-center absolute left-1/2 -translate-x-1/2 bottom-7 z-30 text-white/75 hover:text-white transition-colors cursor-pointer"
        >
          <span className="w-[22px] h-[36px] rounded-full border-2 border-white/55 flex items-start justify-center p-1.5">
            <span className="w-1 h-1.5 rounded-full bg-white pfd-mouse-dot" />
          </span>
        </button>

        {/* Bottom-Right: Circular Frosted Share Button */}
        <div className="absolute right-4 sm:right-8 bottom-6 sm:bottom-8 z-30 flex items-center gap-3">
          {copiedToast && (
            <motion.span
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="px-3 py-1.5 rounded-full bg-white text-[#111111] text-xs font-semibold shadow-lg inline-flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 text-[#7C3AED]" />
              <span>คัดลอกลิงก์แล้ว</span>
            </motion.span>
          )}
          <button
            type="button"
            onClick={handleShare}
            aria-label="แชร์บทความนี้"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white hover:text-[#111111] backdrop-blur-md border border-white/25 text-white flex items-center justify-center shadow-lg transition-colors duration-200 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 2. Single-Column Reading Body */}
      <div
        ref={contentRef}
        className="max-w-[740px] mx-auto px-5 sm:px-6 pt-14 sm:pt-20 pb-16 sm:pb-24 space-y-8"
      >
        {article.subtitleHeading && (
          <h2 className="text-xl sm:text-2xl font-bold text-[#111111] leading-[1.5]">
            {article.subtitleHeading}
          </h2>
        )}

        <div className="space-y-6 text-base sm:text-[17px] text-[#111111]/88 leading-[1.9] font-normal">
          {article.content.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        {article.lyricsBlock && (
          <div className="my-10 p-6 sm:p-8 border-l-4 border-[#7C3AED] bg-[#FAF9FD] space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7C3AED]">
                {article.lyricsBlock.title}
              </p>
              {article.lyricsBlock.subtitle && (
                <p className="text-sm text-[#71717A] mt-1">{article.lyricsBlock.subtitle}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 text-sm sm:text-base font-medium text-[#111111] leading-relaxed">
                {article.lyricsBlock.original.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
              <div className="space-y-2 text-sm sm:text-base text-[#71717A] leading-relaxed">
                {article.lyricsBlock.translation.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>
          </div>
        )}

        {article.inlineImage && (
          <figure className="my-10 space-y-3">
            <div className="rounded-2xl overflow-hidden bg-[#F4F3F7] aspect-[16/10]">
              <SmoothImage
                src={article.inlineImage}
                alt={article.title}
                fallbackTitle={article.title}
                fallbackTag={article.storyLabel || 'THE STORY'}
                containerClassName="w-full h-full"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-center text-xs text-[#71717A]">
              {article.inlineImageCredit || 'Cr. Unkown'}
            </figcaption>
          </figure>
        )}

        {(article.icymiTitle || article.icymiQuote) && (
          <div className="my-10 p-6 sm:p-8 bg-[#F4EEFF] border border-[#7C3AED]/15 space-y-3">
            {article.icymiTitle && (
              <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[#7C3AED]">
                {article.icymiTitle}
              </p>
            )}
            {article.icymiQuote && (
              <blockquote className="text-base sm:text-lg font-medium text-[#111111] leading-[1.75]">
                {article.icymiQuote}
              </blockquote>
            )}
          </div>
        )}

        {article.bullets && article.bullets.length > 0 && (
          <ul className="space-y-4 pt-2">
            {article.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-3.5 text-sm sm:text-base leading-[1.8]">
                <span
                  aria-hidden="true"
                  className="mt-2.5 w-2 h-2 rounded-full bg-[#111111] shrink-0"
                />
                <span>
                  <strong className="font-bold text-[#111111]">{b.lead}</strong>{' '}
                  <span className="text-[#111111]/85">{b.text}</span>
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-8 border-t border-black/[0.08] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-5 py-3 border border-black/20 text-xs sm:text-sm font-semibold text-[#111111] hover:border-[#7C3AED] hover:text-[#7C3AED] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับหน้าหลัก BLOG</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#111111] hover:bg-[#7C3AED] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>{copiedToast ? 'คัดลอกลิงก์แล้ว' : 'แชร์บทความ'}</span>
          </button>
        </div>
      </div>

      {/* 3. Recommended Next Stories ("อ่านเรื่องราวถัดไป") */}
      {recommendations.length > 0 && (
        <section className="w-full border-t border-black/[0.08] bg-[#FAFAFC] py-14 sm:py-20">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl sm:text-2xl font-bold text-[#111111]">
                อ่านเรื่องราวถัดไป
              </h2>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7C3AED]">
                NEXT STORIES
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {recommendations.map((rec) => (
                <article
                  key={rec.id}
                  data-pfd-block={`next-${rec.id}`}
                  data-touch-armed={isArmed(`next-${rec.id}`) ? 'true' : undefined}
                  tabIndex={0}
                  role="button"
                  aria-label={rec.title}
                  onClick={(e) =>
                    handleBlockAction(`next-${rec.id}`, () => onSelectArticle(rec), e)
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleBlockAction(`next-${rec.id}`, () => onSelectArticle(rec), e);
                    }
                  }}
                  className="group bg-white rounded-2xl overflow-hidden border border-black/[0.07] cursor-pointer focus:outline-none flex flex-col"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#F4F3F7]">
                    <SmoothImage
                      src={rec.coverImage}
                      alt={rec.title}
                      fallbackTitle={rec.title}
                      fallbackTag={rec.storyLabel || 'THE STORY'}
                      containerClassName="w-full h-full"
                      className="pfd-card-image w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <h3 className="text-base font-bold text-[#111111] leading-[1.45]">
                      <span className="pfd-card-title">{rec.title}</span>
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-[#71717A]">
                      <span className="w-5 h-5 rounded-full bg-[#111111] text-white text-[10px] font-bold inline-flex items-center justify-center">
                        {getInitial(rec)}
                      </span>
                      <span className="font-medium text-[#111111]">{rec.author}</span>
                      <span>•</span>
                      <span>{rec.displayDate}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </motion.article>
  );
}
