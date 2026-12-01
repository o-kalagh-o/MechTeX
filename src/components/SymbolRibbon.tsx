import { Fragment, useEffect, useRef, useState } from 'react';
import { ChevronDown, Grid3X3 } from 'lucide-react';
import {
  RIBBON_GROUPS,
  type RibbonCategoryGroup,
  type SymbolItem,
} from '../data/symbolLibrary';
import {
  buildMatrixLatex,
  formatInsertToCleanLatex,
  formatInsertToDisplayLatex,
  type MatrixEnv,
} from '../utils/latexTransform';
import { KatexFormula } from './KatexFormula';

interface SymbolRibbonProps {
  onInsertSymbol: (item: SymbolItem, replaceAll?: boolean) => void;
}

interface PopoverAnchor {
  groupId: string;
  left: number;
  top: number;
  width: number;
}

const MATRIX_ENV_OPTIONS: { env: MatrixEnv; label: string }[] = [
  { env: 'bmatrix', label: 'Square [ ]' },
  { env: 'pmatrix', label: 'Round ( )' },
  { env: 'vmatrix', label: 'Det | |' },
  { env: 'Bmatrix', label: 'Brace { }' },
];

const ROW_1_GROUPS = RIBBON_GROUPS.filter((g) => g.row === 1);
const ROW_2_GROUPS = RIBBON_GROUPS.filter((g) => g.row === 2);

export function SymbolRibbon({ onInsertSymbol }: SymbolRibbonProps) {
  const [openPopover, setOpenPopover] = useState<PopoverAnchor | null>(null);
  const [hoveredItem, setHoveredItem] = useState<SymbolItem | null>(null);
  const [matrixEnv, setMatrixEnv] = useState<MatrixEnv>('bmatrix');
  const [hoverDims, setHoverDims] = useState<{ rows: number; cols: number }>({
    rows: 3,
    cols: 3,
  });

  const openIntentTimerRef = useRef<number | null>(null);
  const closeGraceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (openIntentTimerRef.current) window.clearTimeout(openIntentTimerRef.current);
      if (closeGraceTimerRef.current) window.clearTimeout(closeGraceTimerRef.current);
    };
  }, []);

  const clearTimers = () => {
    if (openIntentTimerRef.current) {
      window.clearTimeout(openIntentTimerRef.current);
      openIntentTimerRef.current = null;
    }
    if (closeGraceTimerRef.current) {
      window.clearTimeout(closeGraceTimerRef.current);
      closeGraceTimerRef.current = null;
    }
  };

  const computePopoverAnchor = (
    group: RibbonCategoryGroup,
    el: HTMLElement,
  ): PopoverAnchor => {
    const rect = el.getBoundingClientRect();
    const width = group.hasMatrixBuilder
      ? 520
      : Math.max(256, Math.min(360, rect.width + 140));
    const clampedLeft = Math.max(
      12,
      Math.min(rect.left, window.innerWidth - width - 12),
    );
    return {
      groupId: group.id,
      left: clampedLeft,
      top: rect.bottom + 6,
      width,
    };
  };

  const handleGroupMouseEnter = (
    group: RibbonCategoryGroup,
    el: HTMLElement,
  ) => {
    if (closeGraceTimerRef.current) {
      window.clearTimeout(closeGraceTimerRef.current);
      closeGraceTimerRef.current = null;
    }
    if (openPopover?.groupId === group.id) return;

    if (openIntentTimerRef.current) {
      window.clearTimeout(openIntentTimerRef.current);
    }

    // 80ms hover intent prevents flickering while moving diagonally across ribbon
    openIntentTimerRef.current = window.setTimeout(() => {
      setOpenPopover(computePopoverAnchor(group, el));
    }, 80);
  };

  const handleScheduleClose = () => {
    if (openIntentTimerRef.current) {
      window.clearTimeout(openIntentTimerRef.current);
      openIntentTimerRef.current = null;
    }
    closeGraceTimerRef.current = window.setTimeout(() => {
      setOpenPopover(null);
    }, 110);
  };

  const handlePopoverMouseEnter = () => {
    if (closeGraceTimerRef.current) {
      window.clearTimeout(closeGraceTimerRef.current);
      closeGraceTimerRef.current = null;
    }
  };

  const activeGroup = openPopover
    ? RIBBON_GROUPS.find((g) => g.id === openPopover.groupId) ?? null
    : null;

  const handleInsertMatrix = (rows: number, cols: number) => {
    const template = buildMatrixLatex(rows, cols, matrixEnv, true);
    const clean = buildMatrixLatex(rows, cols, matrixEnv, false).replace(
      /a_\{\d+\}/g,
      '{}',
    );
    onInsertSymbol(
      {
        id: `matrix-${matrixEnv}-${rows}x${cols}`,
        name: `${rows}×${cols} ${matrixEnv}`,
        insertLatex: template,
        cleanLatex: clean,
      },
      false,
    );
    clearTimers();
    setOpenPopover(null);
  };

  const renderGroup = (group: RibbonCategoryGroup) => {
    const isExpanded = openPopover?.groupId === group.id;
    return (
      <div
        key={group.id}
        data-ribbon-group={group.id}
        onMouseEnter={(e) => handleGroupMouseEnter(group, e.currentTarget)}
        onMouseLeave={handleScheduleClose}
        className={`relative flex flex-col gap-0.5 px-1.5 py-0.5 rounded-xl transition-colors shrink-0 ${
          isExpanded
            ? 'bg-[var(--m3-accent-soft)]/50'
            : 'hover:bg-[var(--m3-surface-elevated)]/70'
        }`}
      >
        <div className="flex items-center justify-between gap-1 px-0.5">
          <span className="text-[10px] font-medium text-[var(--m3-text-muted)] leading-none whitespace-nowrap">
            {group.shortTitle}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`w-2.5 h-2.5 text-[var(--m3-text-muted)] transition-transform duration-150 ${
              isExpanded ? 'rotate-180 text-[var(--m3-accent)]' : ''
            }`}
          />
        </div>

        <div className="grid grid-rows-2 grid-flow-col gap-0.5">
          {group.primary.map((item) => {
            const preview =
              item.previewLatex ?? formatInsertToDisplayLatex(item.insertLatex);
            const cleanCmd =
              item.cleanLatex ?? formatInsertToCleanLatex(item.insertLatex);
            const miniScaleClass =
              item.id === 'bmatrix3'
                ? 'scale-[0.5] origin-center'
                : item.id === 'bmatrix2' || item.id === 'cases_piecewise'
                  ? 'scale-[0.68] origin-center'
                  : '';
            return (
              <button
                key={item.id}
                type="button"
                title={`${item.name} — ${cleanCmd}`}
                aria-label={`${item.name} (${cleanCmd})`}
                onMouseEnter={() => setHoveredItem(item)}
                onMouseLeave={() => setHoveredItem(null)}
                onClick={() => {
                  onInsertSymbol(item, Boolean(item.isTemplate));
                  setOpenPopover(null);
                }}
                className="min-w-[26px] h-[25px] px-1 overflow-hidden rounded-[7px] bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-accent-soft)] text-[var(--m3-text)] hover:text-[var(--m3-accent-text)] border border-transparent hover:border-indigo-500/35 flex items-center justify-center transition-colors duration-100 active:scale-95 focus-visible:outline-2 focus-visible:outline-indigo-500 katex-mini-preview"
              >
                <span className={miniScaleClass}>
                  <KatexFormula latex={preview} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Unified symbol and template ribbon"
      className="relative shrink-0 rounded-[20px] bg-[var(--m3-surface)] border border-[var(--m3-border)] px-2.5 py-1.5 transition-colors"
    >
      {/* Row 1: Accents, Powers, Operators, Calculus, Sets, Logic, Arrows */}
      <div className="flex items-stretch gap-1 overflow-x-auto mechtex-scroll pb-1 border-b border-[var(--m3-border)]">
        {ROW_1_GROUPS.map((group, idx) => (
          <Fragment key={group.id}>
            {idx > 0 && (
              <div
                aria-hidden="true"
                className="w-px bg-[var(--m3-border)] self-stretch my-1 shrink-0"
              />
            )}
            {renderGroup(group)}
          </Fragment>
        ))}

        {/* Quiet inline command readout on right edge of Row 1 */}
        <div
          aria-live="polite"
          className="ml-auto pl-2 hidden xl:flex items-center gap-1.5 text-[11px] text-[var(--m3-text-muted)] whitespace-nowrap shrink-0"
        >
          {hoveredItem ? (
            <>
              <span className="font-medium text-[var(--m3-text)] max-w-[140px] truncate">
                {hoveredItem.name}
              </span>
              <span aria-hidden="true">·</span>
              <code className="font-mono text-[var(--m3-accent)] max-w-[150px] truncate">
                {hoveredItem.cleanLatex ??
                  formatInsertToCleanLatex(hoveredItem.insertLatex)}
              </code>
            </>
          ) : (
            <span>Hover any group for more</span>
          )}
        </div>
      </div>

      {/* Row 2: Fractions, Integrals, Roots & Sums, Brackets, Lower/Upper Greek, Relations, Matrices & Mech */}
      <div className="flex items-stretch gap-1 overflow-x-auto mechtex-scroll pt-1">
        {ROW_2_GROUPS.map((group, idx) => (
          <Fragment key={group.id}>
            {idx > 0 && (
              <div
                aria-hidden="true"
                className="w-px bg-[var(--m3-border)] self-stretch my-1 shrink-0"
              />
            )}
            {renderGroup(group)}
          </Fragment>
        ))}
      </div>

      {/* Hover-to-Expand Floating Popover with Invisible Hover Bridge */}
      {activeGroup && openPopover && (
        <div
          role="region"
          aria-label={`${activeGroup.title} extended symbols`}
          onMouseEnter={handlePopoverMouseEnter}
          onMouseLeave={handleScheduleClose}
          style={{
            left: `${openPopover.left}px`,
            top: `${openPopover.top - 8}px`,
            width: `${openPopover.width}px`,
          }}
          className="fixed z-50 pt-2"
        >
          {/* Invisible hover bridge in padding-top ensures cursor transition never drops hover */}
          <div className="rounded-[20px] bg-[var(--m3-surface)] border border-[var(--m3-border)] shadow-2xl p-3 space-y-2.5 max-h-[65vh] overflow-y-auto mechtex-scroll">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--m3-border)]">
              <span className="text-xs font-semibold text-[var(--m3-text)]">
                {activeGroup.title}
              </span>
              <span className="text-[11px] font-mono text-[var(--m3-text-muted)]">
                {activeGroup.primary.length + activeGroup.extended.length} items
              </span>
            </div>

            {/* Interactive Matrix Builder inside Matrices & Mech Templates Popover */}
            {activeGroup.hasMatrixBuilder && (
              <div className="rounded-xl bg-[var(--m3-surface-elevated)] p-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--m3-text)]">
                    <Grid3X3 className="w-3.5 h-3.5 text-[var(--m3-accent)]" />
                    Matrix Builder ({hoverDims.rows} × {hoverDims.cols})
                  </span>
                  <div
                    className="flex items-center gap-1"
                    role="group"
                    aria-label="Matrix bracket style"
                  >
                    {MATRIX_ENV_OPTIONS.map((opt) => (
                      <button
                        key={opt.env}
                        type="button"
                        onClick={() => setMatrixEnv(opt.env)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors whitespace-nowrap ${
                          matrixEnv === opt.env
                            ? 'bg-indigo-600 text-white'
                            : 'text-[var(--m3-text-muted)] hover:text-[var(--m3-text)] hover:bg-[var(--m3-surface-hover)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-6 gap-1 max-w-[200px]">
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
                          className={`h-5 rounded border transition-colors ${
                            active
                              ? 'bg-indigo-500/80 border-indigo-400'
                              : 'bg-[var(--m3-surface)] border-[var(--m3-border)] hover:border-indigo-400/50'
                          }`}
                        />
                      );
                    }),
                  )}
                </div>
              </div>
            )}

            {/* Quick Symbols Grid (Primary + Extended non-templates) */}
            {(() => {
              const symbolButtons = [
                ...activeGroup.primary,
                ...activeGroup.extended.filter((i) => !i.isTemplate),
              ];
              if (symbolButtons.length === 0) return null;
              return (
                <div className="flex flex-wrap gap-1.5">
                  {symbolButtons.map((item) => {
                    const preview =
                      item.previewLatex ??
                      formatInsertToDisplayLatex(item.insertLatex);
                    const cleanCmd =
                      item.cleanLatex ??
                      formatInsertToCleanLatex(item.insertLatex);
                    const isMultiRow =
                      preview.includes('\\begin{') ||
                      item.id.includes('matrix') ||
                      item.id === 'cases_piecewise';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={`${item.name} — ${cleanCmd}`}
                        aria-label={`${item.name} (${cleanCmd})`}
                        onMouseEnter={() => setHoveredItem(item)}
                        onMouseLeave={() => setHoveredItem(null)}
                        onClick={() => {
                          onInsertSymbol(item, false);
                          setOpenPopover(null);
                        }}
                        className={`min-w-[36px] px-2.5 overflow-hidden rounded-xl bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-accent-soft)] text-[var(--m3-text)] hover:text-[var(--m3-accent-text)] border border-transparent hover:border-indigo-500/35 flex items-center justify-center transition-colors active:scale-95 katex-symbol-preview ${
                          isMultiRow ? 'min-h-[44px] py-1.5' : 'h-8.5'
                        }`}
                      >
                        <span
                          className={
                            item.id === 'bmatrix3'
                              ? 'scale-[0.72] origin-center'
                              : isMultiRow
                                ? 'scale-[0.82] origin-center'
                                : ''
                          }
                        >
                          <KatexFormula latex={preview} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            {/* Mechanical Engineering Templates List when present */}
            {(() => {
              const templates = activeGroup.extended.filter((i) => i.isTemplate);
              if (templates.length === 0) return null;
              return (
                <div className="space-y-1.5 pt-1 border-t border-[var(--m3-border)]">
                  <div className="text-[11px] font-semibold text-[var(--m3-text-muted)]">
                    Mechanical & Control Templates
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {templates.map((item) => {
                      const preview =
                        item.previewLatex ??
                        formatInsertToDisplayLatex(item.insertLatex);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setHoveredItem(item)}
                          onMouseLeave={() => setHoveredItem(null)}
                          onClick={() => {
                            onInsertSymbol(item, true);
                            setOpenPopover(null);
                          }}
                          className="text-left rounded-xl bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] border border-transparent hover:border-indigo-500/35 px-2.5 py-2 transition-colors"
                        >
                          <div className="text-[11px] font-semibold text-[var(--m3-text)] truncate">
                            {item.name}
                          </div>
                          {item.subtitle && (
                            <div className="text-[10px] text-[var(--m3-text-muted)] truncate">
                              {item.subtitle}
                            </div>
                          )}
                          <div className="mt-1 overflow-x-auto mechtex-scroll text-[var(--m3-text)] katex-template-preview">
                            <KatexFormula latex={preview} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
