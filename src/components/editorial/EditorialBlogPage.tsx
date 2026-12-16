import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { NewsItem } from '../../types/cms';
import { EditorialArchiveModal } from './EditorialArchiveModal';
import { EditorialArticleReader } from './EditorialArticleReader';
import { EditorialBottomBanner, EditorialFooter } from './EditorialBottomBanner';
import { EditorialMarqueeGrid } from './EditorialMarqueeGrid';
import { EditorialNavbar } from './EditorialNavbar';

interface EditorialBlogPageProps {
  articles: NewsItem[];
  articleId: string | null;
  onSelectArticleId: (articleId: string | null) => void;
  onNavigateMainSite: () => void;
  onOpenAdmin: () => void;
}

/**
 * Complete Editorial Blog & Archive page mounted cleanly at `/blog` and `/blog?article=<id>`.
 * Preserves pure white (#FFFFFF) canvas, #111111 ink, #7C3AED / #A855F7 purple accents,
 * and smooth AnimatePresence page transitions without altering the main site routes.
 */
export function EditorialBlogPage({
  articles,
  articleId,
  onSelectArticleId,
  onNavigateMainSite,
  onOpenAdmin,
}: EditorialBlogPageProps) {
  const [archiveMode, setArchiveMode] = useState<'search' | 'story' | null>(null);

  const activeArticle = useMemo(() => {
    if (!articleId) return null;
    const decoded = (() => {
      try {
        return decodeURIComponent(articleId);
      } catch {
        return articleId;
      }
    })();
    return (
      articles.find(
        (item) => item.id === decoded || item.slug === decoded || item.id === articleId || item.slug === articleId
      ) ?? null
    );
  }, [articles, articleId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );
      if (!isEditable && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setArchiveMode('search');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleOpenArticle = (item: NewsItem) => {
    onSelectArticleId(item.id);
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  };

  const handleBackToBlog = () => {
    onSelectArticleId(null);
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  };

  return (
    <div className="pfd-blog-theme min-h-screen flex flex-col bg-[#FFFFFF] text-[#111111] selection:bg-[#7C3AED] selection:text-white">
      <EditorialNavbar
        isArticleView={Boolean(activeArticle)}
        onLogoClick={() => {
          if (activeArticle) {
            handleBackToBlog();
          } else {
            onNavigateMainSite();
          }
        }}
        onOpenStoryArchive={() => setArchiveMode('story')}
        onOpenSearch={() => setArchiveMode('search')}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activeArticle ? (
            <EditorialArticleReader
              key={`reader-${activeArticle.id}`}
              article={activeArticle}
              allArticles={articles}
              onBack={handleBackToBlog}
              onSelectArticle={handleOpenArticle}
            />
          ) : (
            <motion.div
              key="editorial-blog-index"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <EditorialMarqueeGrid
                articles={articles}
                onSelectArticle={handleOpenArticle}
                onViewAll={() => setArchiveMode('story')}
              />
              <EditorialBottomBanner />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <EditorialFooter
        onNavigateMainSite={onNavigateMainSite}
        onOpenSearch={() => setArchiveMode('search')}
        onOpenAdmin={onOpenAdmin}
      />

      <EditorialArchiveModal
        isOpen={archiveMode !== null}
        mode={archiveMode || 'search'}
        articles={articles}
        onClose={() => setArchiveMode(null)}
        onSelectArticle={handleOpenArticle}
      />
    </div>
  );
}
