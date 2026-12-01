import { useMemo, useRef } from 'react';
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
import {
  tokenizeLatex,
  type CopyMode,
  type LatexToken,
} from '../utils/latexTransform';

interface LatexCodeEditorProps {
  value: string;
  onChange: (latex: string) => void;
  onCopyLatex: (mode: CopyMode) => void;
  onCopyMathML: () => void;
  onSaveFavorite: () => void;
  onOpenExport: () => void;
  isStarred: boolean;
  copiedTarget: string | null;
}

const TOKEN_CLASSES: Record<LatexToken['type'], string> = {
  command: 'text-indigo-600 dark:text-indigo-400 font-medium',
  brace: 'text-amber-600 dark:text-amber-300 font-semibold',
  operator: 'text-sky-600 dark:text-cyan-300',
  number: 'text-emerald-600 dark:text-emerald-300',
  comment: 'text-slate-400 dark:text-slate-500 italic',
  text: 'text-[var(--m3-text)]',
};

export function LatexCodeEditor({
  value,
  onChange,
  onCopyLatex,
  onCopyMathML,
  onSaveFavorite,
  onOpenExport,
  isStarred,
  copiedTarget,
}: LatexCodeEditorProps) {
  const preRef = useRef<HTMLPreElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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
        err instanceof Error ? err.message.replace(/^KaTeX parse error:\s*/i, '') : 'Incomplete syntax';
      return { valid: false, message: msg };
    }
  }, [value]);

  const handleScroll = () => {
    if (!preRef.current || !textareaRef.current) return;
    preRef.current.scrollTop = textareaRef.current.scrollTop;
    preRef.current.scrollLeft = textareaRef.current.scrollLeft;
  };

  return (
    <section
      aria-label="Raw LaTeX code editor and export actions"
      className="rounded-[24px] bg-[var(--m3-surface)] border border-[var(--m3-border)] p-3.5 sm:p-4 flex flex-col gap-2.5"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[var(--m3-text)]">
            Live LaTeX Source
          </h2>
          <span aria-hidden="true" className="text-xs text-[var(--m3-text-muted)]">
            ·
          </span>
          <span className="text-xs font-mono tabular-nums text-[var(--m3-text-muted)]">
            {value.length} chars
          </span>
          {!syntaxStatus.valid && (
            <>
              <span aria-hidden="true" className="text-xs text-[var(--m3-text-muted)]">
                ·
              </span>
              <span className="text-xs text-amber-600 dark:text-amber-400 truncate max-w-[320px]">
                {syntaxStatus.message}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onSaveFavorite}
          disabled={!value.trim()}
          aria-pressed={isStarred}
          aria-label={isStarred ? 'Equation saved to favorites' : 'Save and star equation'}
          className={`h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 ${
            isStarred
              ? 'bg-[var(--m3-accent-soft)] text-[var(--m3-accent-text)]'
              : 'bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] text-[var(--m3-text)]'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${isStarred ? 'fill-current' : ''}`} />
          <span>{isStarred ? 'Starred' : 'Save Formula'}</span>
        </button>
      </div>

      {/* Synchronized Syntax-Highlighted Monospace Editor */}
      <div className="relative rounded-2xl bg-[var(--m3-surface-elevated)] border border-[var(--m3-border)] focus-within:border-indigo-500/60 transition-colors overflow-hidden min-h-[82px]">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none m-0 p-3 font-mono text-[13.5px] leading-[1.55] whitespace-pre-wrap break-words overflow-auto min-h-[82px] max-h-[160px]"
        >
          {value.length > 0 ? (
            tokens.map((token, idx) => (
              <span key={idx} className={TOKEN_CLASSES[token.type]}>
                {token.value}
              </span>
            ))
          ) : (
            <span className="text-[var(--m3-text-muted)] opacity-60">
              Type raw LaTeX here (e.g. \frac&#123;d^2x&#125;&#123;dt^2&#125; + \omega_n^2 x = 0)...
            </span>
          )}
          {'\n'}
        </pre>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          aria-label="Raw LaTeX source code"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          rows={3}
          className="absolute inset-0 w-full h-full resize-none bg-transparent p-3 font-mono text-[13.5px] leading-[1.55] text-transparent caret-[var(--m3-accent)] selection:bg-indigo-500/25 focus:outline-none mechtex-scroll"
        />
      </div>

      {/* One-Click Copy & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCopyLatex('raw')}
            disabled={!value.trim()}
            title="Copy Raw LaTeX (Ctrl+Enter)"
            className="h-10 px-4 rounded-full bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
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
            className="h-10 px-4 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] active:scale-[0.98] disabled:opacity-40 text-[var(--m3-text)] text-xs font-medium inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
          >
            {copiedTarget === 'inline' ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Code2 className="w-3.5 h-3.5 text-[var(--m3-accent)]" />
            )}
            <span>Copy Inline ($...$)</span>
          </button>

          <button
            type="button"
            onClick={() => onCopyLatex('block')}
            disabled={!value.trim()}
            title="Copy Display Block LaTeX $$...$$"
            className="h-10 px-4 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] active:scale-[0.98] disabled:opacity-40 text-[var(--m3-text)] text-xs font-medium inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
          >
            {copiedTarget === 'block' ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[var(--m3-accent)]" />
            )}
            <span>Copy Block ($$...$$)</span>
          </button>

          <button
            type="button"
            onClick={onCopyMathML}
            disabled={!value.trim()}
            title="Copy MathML for pasting directly into Microsoft Word equations (Ctrl+V)"
            className="h-10 px-4 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] active:scale-[0.98] disabled:opacity-40 text-[var(--m3-text)] text-xs font-medium inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
          >
            {copiedTarget === 'mathml' ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <FileCode2 className="w-3.5 h-3.5 text-[var(--m3-accent)]" />
            )}
            <span>Copy MathML (Word)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenExport}
          disabled={!value.trim()}
          className="h-10 px-4 rounded-full bg-[var(--m3-accent-soft)] hover:brightness-110 active:scale-[0.98] disabled:opacity-40 text-[var(--m3-accent-text)] text-xs font-semibold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export PNG / SVG</span>
        </button>
      </div>
    </section>
  );
}
