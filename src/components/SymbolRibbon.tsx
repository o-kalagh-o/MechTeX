import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Grid3X3 } from 'lucide-react';
import {
  SYMBOL_TABS,
  type SymbolItem,
  type SymbolTabId,
} from '../data/symbolLibrary';
import {
  buildMatrixLatex,
  formatInsertToCleanLatex,
  formatInsertToDisplayLatex,
  type MatrixEnv,
} from '../utils/latexTransform';
import { KatexFormula } from './KatexFormula';

interface SymbolRibbonProps {
  activeTab: SymbolTabId;
  onTabChange: (tab: SymbolTabId) => void;
  onInsertSymbol: (latex: string, replaceAll?: boolean) => void;
}

const MATRIX_ENV_OPTIONS: { env: MatrixEnv; label: string; example: string }[] = [
  { env: 'bmatrix', label: 'Square [ ]', example: '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}' },
  { env: 'pmatrix', label: 'Round ( )', example: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { env: 'vmatrix', label: 'Det | |', example: '\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}' },
  { env: 'Bmatrix', label: 'Brace { }', example: '\\begin{Bmatrix} a & b \\\\ c & d \\end{Bmatrix}' },
];

export function SymbolRibbon({
  activeTab,
  onTabChange,
  onInsertSymbol,
}: SymbolRibbonProps) {
  const [hoveredItem, setHoveredItem] = useState<SymbolItem | null>(null);
  const [matrixBuilderOpen, setMatrixBuilderOpen] = useState(false);
  const [matrixEnv, setMatrixEnv] = useState<MatrixEnv>('bmatrix');
  const [hoverDims, setHoverDims] = useState<{ rows: number; cols: number }>({
    rows: 3,
    cols: 3,
  });

  const currentTab = useMemo(
    () => SYMBOL_TABS.find((t) => t.id === activeTab) ?? SYMBOL_TABS[0],
    [activeTab],
  );

  const groupedItems = useMemo(() => {
    const groups = new Map<string, SymbolItem[]>();
    for (const item of currentTab.items) {
      const list = groups.get(item.group) ?? [];
      list.push(item);
      groups.set(item.group, list);
    }
    return Array.from(groups.entries());
  }, [currentTab]);

  const handleInsertMatrix = (rows: number, cols: number) => {
    const latex = buildMatrixLatex(rows, cols, matrixEnv, true);
    onInsertSymbol(latex, false);
    setMatrixBuilderOpen(false);
  };

  return (
    <section
      aria-label="Symbol and template ribbon"
      className="rounded-[24px] bg-[var(--m3-surface)] border border-[var(--m3-border)] p-3.5 transition-colors"
    >
      {/* Top Row: Single-line Pill Tabs */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--m3-border)]">
        <div
          role="tablist"
          aria-label="Symbol categories"
          className="flex items-center gap-1 overflow-x-auto mechtex-scroll"
        >
          {SYMBOL_TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  onTabChange(tab.id);
                  if (tab.id !== 'matrices') setMatrixBuilderOpen(false);
                }}
                className={`relative px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
                  isActive
                    ? 'text-[var(--m3-accent-text)]'
                    : 'text-[var(--m3-text-muted)] hover:text-[var(--m3-text)] hover:bg-[var(--m3-surface-elevated)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeSymbolTab"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[var(--m3-accent-soft)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Matrix Builder Bar when Linear Algebra tab is active */}
      {activeTab === 'matrices' && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--m3-surface-elevated)] px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--m3-text)]">
              <Grid3X3 className="w-3.5 h-3.5 text-[var(--m3-accent)]" />
              Matrix Builder
            </span>
            <span aria-hidden="true" className="text-xs text-[var(--m3-text-muted)]">
              ·
            </span>
            <div className="flex items-center gap-1" role="group" aria-label="Matrix bracket style">
              {MATRIX_ENV_OPTIONS.map((opt) => (
                <button
                  key={opt.env}
                  type="button"
                  onClick={() => setMatrixEnv(opt.env)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    matrixEnv === opt.env
                      ? 'bg-indigo-600 text-white'
                      : 'text-[var(--m3-text-muted)] hover:bg-[var(--m3-surface-hover)] hover:text-[var(--m3-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMatrixBuilderOpen((prev) => !prev)}
              aria-expanded={matrixBuilderOpen}
              className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[var(--m3-accent-soft)] text-[var(--m3-accent-text)] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
            >
              {matrixBuilderOpen
                ? 'Close Grid'
                : `Build ${hoverDims.rows} × ${hoverDims.cols} Matrix`}
            </button>

            {matrixBuilderOpen && (
              <div
                role="dialog"
                aria-label="Select matrix dimensions up to 6 by 6"
                className="absolute right-0 top-full mt-2 z-30 w-60 rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-border)] shadow-xl p-3.5"
              >
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold text-[var(--m3-text)]">
                    Dimensions
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[var(--m3-accent)]">
                    {hoverDims.rows} × {hoverDims.cols}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 6 }).map((_, rIdx) =>
                    Array.from({ length: 6 }).map((__, cIdx) => {
                      const rows = rIdx + 1;
                      const cols = cIdx + 1;
                      const active =
                        rows <= hoverDims.rows && cols <= hoverDims.cols;
                      return (
                        <button
                          key={`${rows}-${cols}`}
                          type="button"
                          aria-label={`Insert ${rows} by ${cols} ${matrixEnv} matrix`}
                          onMouseEnter={() => setHoverDims({ rows, cols })}
                          onFocus={() => setHoverDims({ rows, cols })}
                          onClick={() => handleInsertMatrix(rows, cols)}
                          className={`h-7 rounded-md border transition-colors ${
                            active
                              ? 'bg-indigo-500/80 border-indigo-400'
                              : 'bg-[var(--m3-surface-elevated)] border-[var(--m3-border)] hover:border-indigo-400/50'
                          }`}
                        />
                      );
                    }),
                  )}
                </div>
                <p className="mt-2.5 text-[11px] text-[var(--m3-text-muted)]">
                  Click any cell to insert an editable {matrixEnv} up to 6×6.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Symbol Buttons or Engineering Template Cards */}
      <div
        role="tabpanel"
        aria-label={currentTab.label}
        className="mt-2.5 max-h-[228px] overflow-y-auto mechtex-scroll pr-1 space-y-2"
      >
        {groupedItems.map(([groupName, items]) => {
          const isTemplateGroup = items.some((i) => i.isTemplate);

          if (isTemplateGroup) {
            return (
              <div key={groupName}>
                <div className="text-[11px] font-semibold tracking-wide text-[var(--m3-text-muted)] mb-1.5">
                  {groupName}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                  {items.map((item) => {
                    const preview =
                      item.previewLatex ??
                      formatInsertToDisplayLatex(item.insertLatex);
                    const cleanCmd = formatInsertToCleanLatex(item.insertLatex);
                    const shouldReplace = item.id !== 'cases_piecewise';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={`${item.name} — ${cleanCmd}`}
                        aria-label={`Insert template: ${item.name}`}
                        onMouseEnter={() => setHoveredItem(item)}
                        onMouseLeave={() => setHoveredItem(null)}
                        onClick={() => onInsertSymbol(item.insertLatex, shouldReplace)}
                        className="group text-left rounded-2xl bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] border border-transparent hover:border-indigo-500/35 px-3 py-2 transition-all active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-indigo-500"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--m3-text)] truncate">
                            {item.name}
                          </span>
                          <span className="text-[11px] font-medium text-[var(--m3-accent)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            {shouldReplace ? 'Load' : 'Insert'}
                          </span>
                        </div>
                        {item.subtitle && (
                          <p className="text-[11px] text-[var(--m3-text-muted)] truncate mt-0.5">
                            {item.subtitle}
                          </p>
                        )}
                        <div className="mt-1.5 overflow-x-auto mechtex-scroll py-0.5 text-[var(--m3-text)] katex-template-preview">
                          <KatexFormula latex={preview} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          return (
            <div key={groupName} className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[var(--m3-text-muted)] mr-1 min-w-[84px]">
                {groupName}
              </span>
              {items.map((item) => {
                const preview =
                  item.previewLatex ??
                  formatInsertToDisplayLatex(item.insertLatex);
                const cleanCmd = formatInsertToCleanLatex(item.insertLatex);

                return (
                  <button
                    key={item.id}
                    type="button"
                    title={`${item.name} (${cleanCmd})`}
                    aria-label={`${item.name} (${cleanCmd})`}
                    onMouseEnter={() => setHoveredItem(item)}
                    onMouseLeave={() => setHoveredItem(null)}
                    onClick={() => onInsertSymbol(item.insertLatex, false)}
                    className="group relative min-w-[40px] h-9 px-2.5 rounded-xl bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-accent-soft)] text-[var(--m3-text)] hover:text-[var(--m3-accent-text)] border border-transparent hover:border-indigo-500/30 flex items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-indigo-500 katex-symbol-preview"
                  >
                    <KatexFormula latex={preview} />
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Compact Hover Command Inspection Strip */}
      <div
        aria-live="polite"
        className="mt-2.5 pt-2 border-t border-[var(--m3-border)] flex items-center justify-between gap-3 text-[11px] min-h-[24px]"
      >
        {hoveredItem ? (
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-[var(--m3-text)] truncate">
              {hoveredItem.name}
            </span>
            <span aria-hidden="true" className="text-[var(--m3-text-muted)]">
              ·
            </span>
            <code className="font-mono text-[var(--m3-accent)] truncate">
              {formatInsertToCleanLatex(hoveredItem.insertLatex)}
            </code>
          </div>
        ) : (
          <span className="text-[var(--m3-text-muted)]">
            Hover any symbol or template to inspect its LaTeX command
          </span>
        )}
      </div>
    </section>
  );
}
