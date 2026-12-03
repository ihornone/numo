import { ChevronLeft, ChevronRight, Info, KeyRound } from 'lucide-react';
import { marked } from 'marked';
import { useMemo } from 'react';
import { DOCS_ARTICLES } from '@/features/docs/articles';
import { DocContentViewer } from '@/features/docs/doc-content-viewer';
import { usePreferences } from '@/lib/preferences';

export function DocsPage({
  slug,
  onSelectSlug,
  isAuthenticated = false,
  onGetToken,
}: {
  slug: string;
  onSelectSlug: (slug: string) => void;
  isAuthenticated?: boolean;
  onGetToken?: () => void;
}) {
  const { lang } = usePreferences();
  const uk = lang === 'uk';
  const index = Math.max(
    0,
    DOCS_ARTICLES.findIndex((a) => a.slug === slug),
  );
  const activeArticle = DOCS_ARTICLES[index] || DOCS_ARTICLES[0];
  const prevArticle = index > 0 ? DOCS_ARTICLES[index - 1] : null;
  const nextArticle = index < DOCS_ARTICLES.length - 1 ? DOCS_ARTICLES[index + 1] : null;

  const renderedHtml = useMemo(() => {
    const origin = window.location.origin;
    const md = activeArticle.content.replaceAll('{{ORIGIN}}', origin);
    return marked.parse(md, { async: false }) as string;
  }, [activeArticle]);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-8 sm:py-10">
        {!isAuthenticated && (
          <aside className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm sm:flex-row sm:items-center">
            <Info className="size-5 shrink-0 text-amber-400" />
            <p className="flex-1 leading-relaxed text-foreground/90">
              {uk
                ? 'Ви переглядаєте документацію без авторизації — увесь контент відкритий. Щоб працювати з API, створіть персональний токен акаунта ('
                : 'You are viewing the documentation without signing in — all content is open. To use the API, create a personal account token ('}
              <code className="rounded bg-amber-500/10 px-1 py-0.5 font-mono text-xs text-amber-300">
                numo_…
              </code>
              {uk ? ') в особистому кабінеті.' : ') in your profile.'}
            </p>
            <button
              type="button"
              onClick={onGetToken}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <KeyRound className="size-3.5" />
              <span>{uk ? 'Отримати токен' : 'Get Token'}</span>
            </button>
          </aside>
        )}

        <DocContentViewer htmlContent={renderedHtml} />

        {(prevArticle || nextArticle) && (
          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-border/60 pt-8 sm:grid-cols-2">
            {prevArticle ? (
              <a
                href={`/docs/${prevArticle.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectSlug(prevArticle.slug);
                }}
                className="group flex flex-col gap-1 rounded-xl border border-border/60 bg-card p-4 text-left shadow-xs transition-all hover:border-primary/50 hover:bg-card/80"
              >
                <div className="flex items-center gap-1 text-xs text-muted-foreground transition-colors group-hover:text-primary">
                  <ChevronLeft className="size-3.5" />
                  <span>{uk ? 'Попередня стаття' : 'Previous article'}</span>
                </div>
                <span className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                  {prevArticle.title}
                </span>
              </a>
            ) : (
              <div />
            )}

            {nextArticle ? (
              <a
                href={`/docs/${nextArticle.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectSlug(nextArticle.slug);
                }}
                className="group flex flex-col gap-1 rounded-xl border border-border/60 bg-card p-4 text-right shadow-xs transition-all hover:border-primary/50 hover:bg-card/80 sm:col-start-2"
              >
                <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground transition-colors group-hover:text-primary">
                  <span>{uk ? 'Наступна стаття' : 'Next article'}</span>
                  <ChevronRight className="size-3.5" />
                </div>
                <span className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                  {nextArticle.title}
                </span>
              </a>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
