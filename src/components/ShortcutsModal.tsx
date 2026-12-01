import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: 'Ctrl + Enter', desc: 'Copy Raw LaTeX to clipboard' },
  { keys: 'Ctrl + Shift + C', desc: 'Copy Inline LaTeX ($...$)' },
  { keys: '\\ + text', desc: 'Open live LaTeX command predictor' },
  { keys: '\\frac + Space / Enter', desc: 'Auto-expand macro braces (Auto {} mode)' },
  { keys: '\\left(', desc: 'Expand to \\left(  \\right) centered inside' },
  { keys: 'Tab', desc: 'Jump to next empty {} placeholder slot' },
  { keys: '/', desc: 'Convert preceding term into fraction (Visual Canvas)' },
  { keys: 'Ctrl + Z / Ctrl + Y', desc: 'Undo / Redo inside visual canvas' },
];

export function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[28px] bg-[var(--m3-surface)] border border-[var(--m3-border)] shadow-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[var(--m3-accent)]" />
            <h2
              id="shortcuts-dialog-title"
              className="text-base font-semibold text-[var(--m3-text)]"
            >
              Keyboard Shortcuts & Auto {'{}'} Tips
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="h-8 w-8 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] text-[var(--m3-text)] inline-flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-[var(--m3-border)]">
          {SHORTCUTS.map((row) => (
            <div
              key={row.keys}
              className="py-2 flex items-center justify-between gap-4 text-xs"
            >
              <span className="text-[var(--m3-text-muted)]">{row.desc}</span>
              <kbd className="px-2 py-0.5 rounded-lg bg-[var(--m3-surface-elevated)] border border-[var(--m3-border)] font-mono text-[11px] text-[var(--m3-text)] whitespace-nowrap shrink-0">
                {row.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
