import { AnimatePresence, motion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTouchBlockPreview } from '../../hooks/useTouchBlockPreview';
import { NewsItem } from '../../types/cms';
import { FourPointStar } from './EditorialArtwork';
import { SmoothImage } from './SmoothImage';

interface EditorialArchiveModalProps {
  isOpen: boolean;
  mode: 'search' | 'story';
  articles: NewsItem[];
  onClose: () => void;
  onSelectArticle: (article: NewsItem) => void;
}

/**
 * Full archive & live keyword search modal triggered from:
 * - Navbar magnifying glass button or Cmd/Ctrl + K
 * - Navbar "THE STORY" link
 * - Grid "View all ->" button or Footer "Archive Search"
 */
export function EditorialArchiveModal({
  isOpen,
  mode,
  articles,
  onClose,
  onSelectArticle,
}: EditorialArchiveModalProps) {
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { isArmed, handleBlockAction } = useTouchBlockPreview(`archive-${isOpen ? 'open' : 'closed'}`);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelectedTag('ALL');
    const t = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(t);
  }, [isOpen, mode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    articles.forEach((a) => {
      a.tags.forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      });
    });
    return ['ALL', ...Array.from(counts.keys()).slice(0, 8)];
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((item) => {
      const tagOk = selectedTag === 'ALL' || item.tags.includes(selectedTag);
      if (!tagOk) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q)) ||
        item.content.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [articles, query, selectedTag]);

  const getInitial = (item: NewsItem) =>
    (item.authorInitial || item.author?.[0] || 'D').toUpperCase();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-md flex items-start justify-center p-3 sm:p-6 pt-10 sm:pt-16 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={mode === 'story' ? 'THE STORY Archive' : 'Archive Search'}
            className="w-full max-w-4xl rounded-3xl bg-white text-[#111111] shadow-[0_24px_80px_rgba(17,17,17,0.22)] border border-black/10 overflow-hidden mb-10"
          >
            {/* Header + Search Input */}
            <div className="p-5 sm:p-7 border-b border-black/[0.08]">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-2.5">
                  <FourPointStar size={18} color="#7C3AED" className="pfd-star-cw" />
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#7C3AED]">
                    {mode === 'story' ? 'THE STORY · FULL ARCHIVE' : 'ARCHIVE SEARCH'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="ปิดหน้าต่าง"
                  className="w-9 h-9 rounded-full border border-black/10 flex items-center justify-center text-[#111111] hover:border-[#7C3AED] hover:text-[#7C3AED] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-5 h-5 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ค้นหาบทความ เรื่องราว สมาชิก หรือเพลงของ DICE..."
                  className="w-full h-12 sm:h-13 pl-12 pr-4 rounded-2xl bg-[#F4F3F7] text-sm sm:text-base text-[#111111] placeholder:text-[#71717A] border border-transparent focus:border-[#7C3AED] focus:bg-white focus:outline-none transition-colors"
                />
              </div>

              <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
                {availableTags.map((tag) => {
                  const active = selectedTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(tag)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#7C3AED] text-white'
                          : 'bg-[#F4F3F7] text-[#111111]/75 hover:text-[#7C3AED]'
                      }`}
                    >
                      {tag === 'ALL' ? `ทั้งหมด (${articles.length})` : tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Results List */}
            <div className="max-h-[62vh] overflow-y-auto divide-y divide-black/[0.07] px-5 sm:px-7">
              {filtered.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="text-base font-semibold text-[#111111]">
                    ไม่พบบทความที่ตรงกับคำค้นหา "{query}"
                  </p>
                  <p className="text-sm text-[#71717A]">
                    ลองใช้คำสำคัญอื่น เช่น DICE, Mona Lisa, Possibilities หรือ THE STORY
                  </p>
                </div>
              ) : (
                filtered.map((item) => (
                  <article
                    key={item.id}
                    data-pfd-block={`archive-${item.id}`}
                    data-touch-armed={isArmed(`archive-${item.id}`) ? 'true' : undefined}
                    tabIndex={0}
                    role="button"
                    onClick={(e) =>
                      handleBlockAction(
                        `archive-${item.id}`,
                        () => {
                          onSelectArticle(item);
                          onClose();
                        },
                        e
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleBlockAction(
                          `archive-${item.id}`,
                          () => {
                            onSelectArticle(item);
                            onClose();
                          },
                          e
                        );
                      }
                    }}
                    className="py-4 sm:py-5 flex items-center justify-between gap-4 cursor-pointer focus:outline-none"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7C3AED]">
                        <span>{item.storyLabel || 'THE STORY'}</span>
                        <span className="text-black/20">•</span>
                        <span className="text-[#71717A] font-normal normal-case tracking-normal">
                          {item.displayDate}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-[#111111] leading-[1.45]">
                        <span className="pfd-card-title">{item.title}</span>
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-[#71717A]">
                        <span className="w-5 h-5 rounded-full bg-[#111111] text-white text-[10px] font-bold inline-flex items-center justify-center">
                          {getInitial(item)}
                        </span>
                        <span>{item.author}</span>
                        <span>•</span>
                        <span>{item.readTime}</span>
                      </div>
                    </div>

                    <div className="w-24 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden shrink-0 bg-[#F4F3F7]">
                      <SmoothImage
                        src={item.coverImage}
                        alt={item.title}
                        fallbackTitle={item.title}
                        fallbackTag={item.storyLabel || 'THE STORY'}
                        containerClassName="w-full h-full"
                        className="pfd-card-image w-full h-full object-cover"
                      />
                    </div>
                  </article>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
