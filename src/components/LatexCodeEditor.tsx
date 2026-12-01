import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import katex from 'katex';
import {
  Bookmark,
  Check,
  Code2,
  Copy,
  Download,
  FileCode2,
  Sparkles,
} from 'lucide-react';
import { LATEX_PREDICTOR_ITEMS } from '../data/symbolLibrary';
import {
  applyPredictorAccept,
  filterPredictorItems,
  findLatexCommandQuery,
  findNextPlaceholderCaret,
  handleMacroExpand,
  handleSmartBackspace,
  handleSmartBracketInput,
  insertSnippetAtCaret,
  type CommandQueryMatch,
  type PredictorEntry,
} from '../utils/latexEditorLogic';
import {
  tokenizeLatex,
  type CopyMode,
  type LatexToken,
} from '../utils/latexTransform';
import { KatexFormula } from './KatexFormula';

export interface LatexCodeEditorHandle {
  insertSnippet: (cleanSnippet: string) => void;
  focus: () => void;
}

interface LatexCodeEditorProps {
  value: string;
  onChange: (latex: string) => void;
  onFocusEditor?: () => void;
  onCopyLatex: (mode: CopyMode) => void;
  onCopyMathML: () => void;
  onSaveFavorite: () => void;
  onOpenExport: () => void;
  isStarred: boolean;
  copiedTarget: string | null;
}

interface PredictorPosition {
  left: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

const TOKEN_CLASSES: Record<LatexToken['type'], string> = {
  command: 'text-indigo-600 dark:text-indigo-400 font-medium',
  brace: 'text-amber-600 dark:text-amber-300 font-semibold',
  operator: 'text-sky-600 dark:text-cyan-300',
  number: 'text-emerald-600 dark:text-emerald-300',
  comment: 'text-slate-400 dark:text-slate-500 italic',
  text: 'text-[var(--m3-text)]',
};

const PREDICTOR_WIDTH = 340;
const PREDICTOR_MAX_HEIGHT = 248;

export const LatexCodeEditor = forwardRef<
  LatexCodeEditorHandle,
  LatexCodeEditorProps
>(function LatexCodeEditor(
  {
    value,
    onChange,
    onFocusEditor,
    onCopyLatex,
    onCopyMathML,
    onSaveFavorite,
    onOpenExport,
    isStarred,
    copiedTarget,
  },
  ref,
) {
  const preRef = useRef<HTMLPreElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const caretMarkerRef = useRef<HTMLSpanElement | null>(null);
  const predictorListRef = useRef<HTMLDivElement | null>(null);
  const pendingCaretRef = useRef<number | null>(null);

  const [autoPairsEnabled, setAutoPairsEnabled] = useState(true);
  const [caretPos, setCaretPos] = useState<number>(value.length);
  const [dismissedRangeKey, setDismissedRangeKey] = useState<string | null>(
    null,
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const [predictorPos, setPredictorPos] = useState<PredictorPosition | null>(
    null,
  );

  // Restore exact caret position synchronously after React applies controlled value
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el || pendingCaretRef.current === null) return;
    const targetCaret = pendingCaretRef.current;
    pendingCaretRef.current = null;
    el.focus();
    el.setSelectionRange(targetCaret, targetCaret);
    setCaretPos(targetCaret);
  }, [value]);

  const applyEdit = (nextValue: string, nextCaret: number) => {
    pendingCaretRef.current = nextCaret;
    setDismissedRangeKey(null);
    setActiveIndex(0);
    onChange(nextValue);
  };

  useImperativeHandle(ref, () => ({
    insertSnippet: (cleanSnippet: string) => {
      const el = textareaRef.current;
      const selStart = el ? el.selectionStart : value.length;
      const selEnd = el ? el.selectionEnd : value.length;
      const { nextValue, nextCaret } = insertSnippetAtCaret(
        value,
        selStart,
        selEnd,
        cleanSnippet,
      );
      applyEdit(nextValue, nextCaret);
    },
    focus: () => {
      textareaRef.current?.focus();
    },
  }));

  const tokens = useMemo(() => tokenizeLatex(value), [value]);

  const syntaxStatus = useMemo(() => {
    if (!value.trim()) return { valid: true, message: '' };
    try {
      katex.renderToString(value, {
        displayMode: true,
        throwOnError: true,
        strict: false,
      });
      return { valid: true, message: 'Valid LaTeX' };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message.replace(/^KaTeX parse error:\s*/i, '')
          : 'Incomplete syntax';
      return { valid: false, message: msg };
    }
  }, [value]);

  const commandQuery: CommandQueryMatch | null = useMemo(() => {
    if (!isFocused) return null;
    return findLatexCommandQuery(value, caretPos);
  }, [isFocused, value, caretPos]);

  const predictorResults = useMemo(() => {
    if (!commandQuery) return [];
    const rangeKey = `${commandQuery.start}:${commandQuery.query}`;
    if (dismissedRangeKey === rangeKey) return [];
    return filterPredictorItems(LATEX_PREDICTOR_ITEMS, commandQuery.query, 10);
  }, [commandQuery, dismissedRangeKey]);

  const predictorOpen = Boolean(commandQuery && predictorResults.length > 0);

  // Clamp active highlight index when filtered items change
  useEffect(() => {
    if (activeIndex >= predictorResults.length) {
      setActiveIndex(0);
    }
  }, [predictorResults.length, activeIndex]);

  // Keep highlighted option visible when navigating via keyboard
  useEffect(() => {
    if (!predictorOpen || !predictorListRef.current) return;
    const activeEl = predictorListRef.current.querySelector<HTMLElement>(
      `[data-predictor-index="${activeIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, predictorOpen]);

  // Measure pixel coordinates of `\command` anchor inside textarea for floating dropdown
  useLayoutEffect(() => {
    if (!predictorOpen || !commandQuery || !textareaRef.current || !mirrorRef.current || !caretMarkerRef.current) {
      setPredictorPos(null);
      return;
    }

    const ta = textareaRef.current;
    const mirror = mirrorRef.current;
    const marker = caretMarkerRef.current;

    mirror.style.width = `${ta.clientWidth}px`;
    const taRect = ta.getBoundingClientRect();

    const relLeft = marker.offsetLeft - ta.scrollLeft;
    const relTop = marker.offsetTop - ta.scrollTop;
    const lineHeight = 22;

    const screenX = taRect.left + relLeft;
    const screenBottom = taRect.top + relTop + lineHeight;
    const screenTop = taRect.top + relTop;

    const clampedLeft = Math.max(
      12,
      Math.min(screenX, window.innerWidth - PREDICTOR_WIDTH - 12),
    );

    const spaceBelow = Math.max(120, window.innerHeight - screenBottom - 12);
    const spaceAbove = Math.max(120, screenTop - 12);

    if (spaceBelow < 150 && spaceAbove > spaceBelow) {
      setPredictorPos({
        left: clampedLeft,
        bottom: window.innerHeight - screenTop + 4,
        maxHeight: Math.min(PREDICTOR_MAX_HEIGHT, spaceAbove),
      });
    } else {
      setPredictorPos({
        left: clampedLeft,
        top: screenBottom + 4,
        maxHeight: Math.min(PREDICTOR_MAX_HEIGHT, spaceBelow),
      });
    }
  }, [predictorOpen, commandQuery, value, caretPos]);

  const handleAcceptPredictor = (entry: PredictorEntry) => {
    if (!commandQuery) return;
    const { nextValue, nextCaret } = applyPredictorAccept(
      value,
      commandQuery.start,
      commandQuery.end,
      entry.snippet,
    );
    applyEdit(nextValue, nextCaret);
  };

  const handleScroll = () => {
    if (!preRef.current || !textareaRef.current) return;
    preRef.current.scrollTop = textareaRef.current.scrollTop;
    preRef.current.scrollLeft = textareaRef.current.scrollLeft;
  };

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const nextVal = e.target.value;
    const nextCaret = e.target.selectionStart ?? nextVal.length;
    setCaretPos(nextCaret);
    setDismissedRangeKey(null);
    setActiveIndex(0);
    onChange(nextVal);
  };

  const syncCaretFromTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    setCaretPos(el.selectionStart ?? 0);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const selStart = el.selectionStart ?? 0;
    const selEnd = el.selectionEnd ?? selStart;

    // 1. LaTeX Predictor Navigation & Acceptance
    if (predictorOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % predictorResults.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(
          (prev) =>
            (prev - 1 + predictorResults.length) % predictorResults.length,
        );
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (commandQuery) {
          setDismissedRangeKey(`${commandQuery.start}:${commandQuery.query}`);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const selected = predictorResults[activeIndex] ?? predictorResults[0];
        if (selected) {
          handleAcceptPredictor(selected);
        }
        return;
      }
    }

    if (!autoPairsEnabled) {
      return;
    }

    // 2. Auto-expand known macros (\frac, \sqrt, \int, \sum, \lim) on Space or Enter
    if ((e.key === ' ' || e.key === 'Enter') && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      const expanded = handleMacroExpand(value, selStart, selEnd);
      if (expanded) {
        e.preventDefault();
        applyEdit(expanded.nextValue, expanded.nextCaret);
        return;
      }
    }

    // 3. Tab jumps smoothly to the next empty `{}` placeholder when predictor is closed
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      const nextSlot = findNextPlaceholderCaret(value, selStart);
      if (nextSlot !== null) {
        e.preventDefault();
        el.setSelectionRange(nextSlot, nextSlot);
        setCaretPos(nextSlot);
        return;
      }
    }

    // 4. Smart Backspace inside empty bracket pairs
    if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const removed = handleSmartBackspace(value, selStart, selEnd);
      if (removed) {
        e.preventDefault();
        applyEdit(removed.nextValue, removed.nextCaret);
        return;
      }
    }

    // 5. Smart Auto-Closing Brackets `(`, `[`, `{`, `|`, step-over closing, & `\left(` expansion
    if (
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      (e.key === '(' ||
        e.key === '[' ||
        e.key === '{' ||
        e.key === '|' ||
        e.key === ')' ||
        e.key === ']' ||
        e.key === '}')
    ) {
      const bracketEdit = handleSmartBracketInput(
        value,
        selStart,
        selEnd,
        e.key,
      );
      if (bracketEdit) {
        e.preventDefault();
        applyEdit(bracketEdit.nextValue, bracketEdit.nextCaret);
      }
    }
  };

  return (
    <section
      aria-label="Raw LaTeX code editor and export actions"
      className="flex-1 min-h-0 rounded-[20px] bg-[var(--m3-surface)] border border-[var(--m3-border)] px-3 py-2 flex flex-col gap-1.5"
    >
      {/* Header row with Auto {} toggle & Save Formula */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-xs sm:text-sm font-semibold text-[var(--m3-text)] whitespace-nowrap">
            Live LaTeX Source
          </h2>
          <span aria-hidden="true" className="text-xs text-[var(--m3-text-muted)]">
            ·
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[var(--m3-text-muted)] whitespace-nowrap">
            {value.length} chars
          </span>
          {!syntaxStatus.valid && (
            <>
              <span aria-hidden="true" className="text-xs text-[var(--m3-text-muted)]">
                ·
              </span>
              <span className="text-[11px] text-amber-600 dark:text-amber-400 truncate max-w-[260px]">
                {syntaxStatus.message}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Auto {} Mode Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={autoPairsEnabled}
            aria-label="Toggle Auto {} smart brackets and macro expansion"
            title="Auto-close brackets, expand \\left( and macros on Space/Enter, Tab to next {}"
            onClick={() => setAutoPairsEnabled((prev) => !prev)}
            className={`h-7 px-2.5 rounded-full inline-flex items-center gap-2 text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
              autoPairsEnabled
                ? 'bg-[var(--m3-accent-soft)] border-indigo-500/30 text-[var(--m3-accent-text)]'
                : 'bg-[var(--m3-surface-elevated)] border-transparent text-[var(--m3-text-muted)] hover:text-[var(--m3-text)]'
            }`}
          >
            <span className="font-mono">Auto {'{}'}</span>
            <span
              aria-hidden="true"
              className={`w-6 h-3.5 rounded-full p-0.5 transition-colors flex items-center ${
                autoPairsEnabled ? 'bg-indigo-600' : 'bg-slate-400/50 dark:bg-slate-600'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full bg-white shadow-xs transition-transform ${
                  autoPairsEnabled ? 'translate-x-2.5' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={onSaveFavorite}
            disabled={!value.trim()}
            aria-pressed={isStarred}
            aria-label={isStarred ? 'Equation saved to favorites' : 'Save and star equation'}
            className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 ${
              isStarred
                ? 'bg-[var(--m3-accent-soft)] text-[var(--m3-accent-text)]'
                : 'bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] text-[var(--m3-text)]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isStarred ? 'fill-current' : ''}`} />
            <span>{isStarred ? 'Starred' : 'Save Formula'}</span>
          </button>
        </div>
      </div>

      {/* Synchronized Syntax-Highlighted Monospace Editor */}
      <div className="relative flex-1 min-h-[72px] rounded-2xl bg-[var(--m3-surface-elevated)] border border-[var(--m3-border)] focus-within:border-indigo-500/60 transition-colors overflow-hidden">
        {/* Hidden Caret Mirror for Pixel-Exact Predictor Placement */}
        <div
          ref={mirrorRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute left-0 top-0 p-2.5 font-mono text-[13.5px] leading-[1.55] whitespace-pre-wrap break-words"
        >
          {commandQuery ? (
            <>
              <span>{value.slice(0, commandQuery.start)}</span>
              <span ref={caretMarkerRef}>\</span>
            </>
          ) : null}
        </div>

        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-0 p-2.5 font-mono text-[13.5px] leading-[1.55] whitespace-pre-wrap break-words overflow-hidden"
        >
          {value.length > 0 ? (
            tokens.map((token, idx) => (
              <span key={idx} className={TOKEN_CLASSES[token.type]}>
                {token.value}
              </span>
            ))
          ) : (
            <span className="text-[var(--m3-text-muted)] opacity-60">
              Type raw LaTeX or \ for autocomplete (e.g. \frac&#123;&#125;&#123;&#125;, \partial)...
            </span>
          )}
          {'\n'}
        </pre>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onClick={syncCaretFromTextarea}
          onKeyUp={syncCaretFromTextarea}
          onFocus={() => {
            setIsFocused(true);
            onFocusEditor?.();
            syncCaretFromTextarea();
          }}
          onBlur={() => {
            // Delay slightly so mousedown/click on predictor item executes cleanly
            window.setTimeout(() => setIsFocused(false), 120);
          }}
          onScroll={handleScroll}
          aria-label="Raw LaTeX source code"
          aria-autocomplete="list"
          aria-expanded={predictorOpen}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          className="absolute inset-0 w-full h-full resize-none bg-transparent p-2.5 font-mono text-[13.5px] leading-[1.55] text-transparent caret-[var(--m3-accent)] selection:bg-indigo-500/25 focus:outline-none overflow-y-auto mechtex-scroll"
        />
      </div>

      {/* Floating CodeCogs-Style LaTeX Predictor Dropdown */}
      {predictorOpen && predictorPos && (
        <div
          ref={predictorListRef}
          role="listbox"
          aria-label="LaTeX command suggestions"
          style={{
            left: `${predictorPos.left}px`,
            ...(predictorPos.top !== undefined
              ? { top: `${predictorPos.top}px` }
              : {}),
            ...(predictorPos.bottom !== undefined
              ? { bottom: `${predictorPos.bottom}px` }
              : {}),
            width: `${PREDICTOR_WIDTH}px`,
            maxHeight: `${predictorPos.maxHeight}px`,
          }}
          className="fixed z-50 overflow-y-auto mechtex-scroll rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-border)] shadow-2xl p-1.5 space-y-0.5"
        >
          {predictorResults.map((item, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                data-predictor-index={idx}
                onMouseDown={(e) => {
                  // Prevent textarea blur before accepting
                  e.preventDefault();
                  handleAcceptPredictor(item);
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`w-full text-left px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                  isSelected
                    ? 'bg-[var(--m3-accent-soft)] text-[var(--m3-accent-text)]'
                    : 'hover:bg-[var(--m3-surface-elevated)] text-[var(--m3-text)]'
                }`}
              >
                <div className="min-w-0 flex flex-col">
                  <code className="font-mono text-xs font-medium truncate">
                    {item.snippet}
                  </code>
                  <span
                    className={`text-[11px] truncate ${
                      isSelected
                        ? 'text-[var(--m3-accent-text)]/80'
                        : 'text-[var(--m3-text-muted)]'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                <div className="shrink-0 pl-2 text-[var(--m3-text)] katex-predictor-preview">
                  <KatexFormula latex={item.previewLatex} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Compact One-Click Copy & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 shrink-0 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onCopyLatex('raw')}
            disabled={!value.trim()}
            title="Copy Raw LaTeX (Ctrl+Enter)"
            className="h-8 px-3.5 rounded-full bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            {copiedTarget === 'raw' ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>Copy Raw LaTeX</span>
          </button>

          <button
            type="button"
            onClick={() => onCopyLatex('inline')}
            disabled={!value.trim()}
            title="Copy Inline LaTeX $...$ (Ctrl+Shift+C)"
            className="h-8 px-3 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] active:scale-[0.98] disabled:opacity-40 text-[var(--m3-text)] text-xs font-medium inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
          >
            {copiedTarget === 'inline' ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Code2 className="w-3.5 h-3.5 text-[var(--m3-accent)]" />
            )}
            <span>Inline ($...$)</span>
          </button>

          <button
            type="button"
            onClick={() => onCopyLatex('block')}
            disabled={!value.trim()}
            title="Copy Display Block LaTeX $$...$$"
            className="h-8 px-3 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] active:scale-[0.98] disabled:opacity-40 text-[var(--m3-text)] text-xs font-medium inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
          >
            {copiedTarget === 'block' ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[var(--m3-accent)]" />
            )}
            <span>Block ($$...$$)</span>
          </button>

          <button
            type="button"
            onClick={onCopyMathML}
            disabled={!value.trim()}
            title="Copy MathML for pasting directly into Microsoft Word equations (Ctrl+V)"
            className="h-8 px-3 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] active:scale-[0.98] disabled:opacity-40 text-[var(--m3-text)] text-xs font-medium inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
          >
            {copiedTarget === 'mathml' ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <FileCode2 className="w-3.5 h-3.5 text-[var(--m3-accent)]" />
            )}
            <span>MathML (Word)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenExport}
          disabled={!value.trim()}
          className="h-8 px-3.5 rounded-full bg-[var(--m3-accent-soft)] hover:brightness-110 active:scale-[0.98] disabled:opacity-40 text-[var(--m3-accent-text)] text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export PNG / SVG</span>
        </button>
      </div>
    </section>
  );
});
