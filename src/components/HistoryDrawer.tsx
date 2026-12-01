import { useMemo, useState } from 'react';
import { History, Search, Star, Trash2, X } from 'lucide-react';
import {
  filterHistoryEquations,
  type EquationHistoryItem,
} from '../utils/latexTransform';
import { KatexFormula } from './KatexFormula';

interface HistoryDrawerProps {
  items: EquationHistoryItem[];
  activeLatex: string;
  onSelectEquation: (latex: string) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onClearNonStarred: () => void;
  onCloseMobile?: () => void;
}

export function HistoryDrawer({
  items,
  activeLatex,
  onSelectEquation,
  onToggleFavorite,
  onDeleteItem,
  onClearNonStarred,
  onCloseMobile,
}: HistoryDrawerProps) {
  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const filtered = useMemo(
    () => filterHistoryEquations(items, query, onlyFavorites),
    [items, query, onlyFavorites],
  );

  const favoriteCount = useMemo(
    () => items.filter((item) => item.favorite).length,
    [items],
  );

  const formatTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  return (
    <aside
      aria-label="Equation history and favorites"
      className="h-full min-h-0 flex flex-col rounded-[20px] bg-[var(--m3-surface)] border border-[var(--m3-border)] p-3"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--m3-border)] shrink-0">
        <div className="flex items-center gap-1.5">
          <History className="w-4 h-4 text-[var(--m3-accent)]" />
          <h2 className="text-xs sm:text-sm font-semibold text-[var(--m3-text)]">
            Saved Equations
          </h2>
          <span className="text-[11px] font-mono tabular-nums text-[var(--m3-text-muted)]">
            {items.length}/50
          </span>
        </div>

        <div className="flex items-center gap-1">
          {items.length > favoriteCount && (
            <button
              type="button"
              onClick={onClearNonStarred}
              className="px-2 py-0.5 rounded-full text-[11px] font-medium text-[var(--m3-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors whitespace-nowrap"
            >
              Clear recent
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close history panel"
              className="lg:hidden h-7 w-7 rounded-full bg-[var(--m3-surface-elevated)] text-[var(--m3-text)] inline-flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Search + Segmented Filter */}
      <div className="mt-2.5 flex flex-col gap-1.5 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--m3-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search history or LaTeX..."
            aria-label="Search saved equations"
            className="w-full h-8 pl-8 pr-3 rounded-full bg-[var(--m3-surface-elevated)] border border-[var(--m3-border)] text-xs text-[var(--m3-text)] placeholder:text-[var(--m3-text-muted)] focus:outline-none focus:border-indigo-500/60"
          />
        </div>

        <div
          role="group"
          aria-label="Filter saved equations"
          className="grid grid-cols-2 gap-1 p-0.5 rounded-full bg-[var(--m3-surface-elevated)]"
        >
          <button
            type="button"
            onClick={() => setOnlyFavorites(false)}
            className={`h-6.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
              !onlyFavorites
                ? 'bg-[var(--m3-surface)] text-[var(--m3-text)] shadow-xs'
                : 'text-[var(--m3-text-muted)] hover:text-[var(--m3-text)]'
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyFavorites(true)}
            className={`h-6.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
              onlyFavorites
                ? 'bg-[var(--m3-surface)] text-[var(--m3-text)] shadow-xs'
                : 'text-[var(--m3-text-muted)] hover:text-[var(--m3-text)]'
            }`}
          >
            Starred ({favoriteCount})
          </button>
        </div>
      </div>

      {/* Internal-Scroll Saved Equations List (only scrolling region) */}
      <div
        data-testid="saved-equations-list"
        className="mt-2.5 flex-1 min-h-0 overflow-y-auto mechtex-scroll space-y-2 pr-0.5"
      >
        {filtered.length === 0 ? (
          <div className="py-8 px-3 text-center rounded-2xl bg-[var(--m3-surface-elevated)]">
            <p className="text-xs font-medium text-[var(--m3-text)]">
              {onlyFavorites
                ? 'No starred formulas yet'
                : query
                  ? 'No matching equations'
                  : 'Your equation history is empty'}
            </p>
            <p className="mt-1 text-[11px] text-[var(--m3-text-muted)]">
              {onlyFavorites
                ? 'Click the star icon on any equation to pin it here.'
                : 'Equations you edit, copy, or save appear automatically.'}
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const isCurrent = item.latex.trim() === activeLatex.trim();
            return (
              <div
                key={item.id}
                className={`rounded-2xl p-2.5 transition-colors border ${
                  isCurrent
                    ? 'bg-[var(--m3-accent-soft)]/45 border-indigo-500/40'
                    : 'bg-[var(--m3-surface-elevated)] border-transparent hover:border-[var(--m3-border)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectEquation(item.latex)}
                  aria-label={`Load equation ${item.label ?? item.latex}`}
                  className="w-full text-left focus-visible:outline-2 focus-visible:outline-indigo-500 rounded-lg"
                >
                  <div className="overflow-x-auto mechtex-scroll py-0.5 text-[var(--m3-text)] katex-template-preview">
                    <KatexFormula latex={item.latex} />
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--m3-text-muted)]">
                    <span className="font-mono truncate max-w-[155px]">
                      {item.label ?? item.latex}
                    </span>
                    <span className="tabular-nums shrink-0">
                      {formatTime(item.updatedAt)}
                    </span>
                  </div>
                </button>

                <div className="mt-1.5 pt-1.5 border-t border-[var(--m3-border)] flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    aria-label={
                      item.favorite
                        ? `Unstar equation ${item.latex}`
                        : `Star equation ${item.latex}`
                    }
                    className={`h-6 px-2 rounded-full inline-flex items-center gap-1 text-[11px] font-medium transition-colors ${
                      item.favorite
                        ? 'text-amber-500 bg-amber-500/15'
                        : 'text-[var(--m3-text-muted)] hover:text-[var(--m3-text)] hover:bg-[var(--m3-surface-hover)]'
                    }`}
                  >
                    <Star
                      className={`w-3 h-3 ${item.favorite ? 'fill-current' : ''}`}
                    />
                    <span>{item.favorite ? 'Starred' : 'Star'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Delete equation ${item.latex}`}
                    className="h-6 w-6 rounded-full inline-flex items-center justify-center text-[var(--m3-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
