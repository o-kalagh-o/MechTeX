import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { MathfieldElement } from 'mathlive';
import {
  Eraser,
  Keyboard,
  Redo2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

// Ensure MathLive runs 100% offline with bundled static fonts and no audio fetches
MathfieldElement.fontsDirectory = null;
MathfieldElement.soundsDirectory = null;

export interface VisualCanvasHandle {
  insertLatex: (latex: string, replaceAll?: boolean) => void;
  undo: () => void;
  redo: () => void;
  clear: () => void;
  focus: () => void;
}

interface VisualCanvasProps {
  value: string;
  onChange: (latex: string) => void;
  onFocusCanvas?: () => void;
}

const ZOOM_LEVELS = [0.75, 0.9, 1, 1.15, 1.35] as const;

export const VisualCanvas = forwardRef<VisualCanvasHandle, VisualCanvasProps>(
  function VisualCanvas({ value, onChange, onFocusCanvas }, ref) {
    const mathfieldRef = useRef<MathfieldElement | null>(null);
    const suppressNextInputRef = useRef(false);
    const [zoomIndex, setZoomIndex] = useState(2); // 1.0x default
    const [vkVisible, setVkVisible] = useState(false);

    // Sync external LaTeX edits -> MathLive canvas without clobbering active typing
    useEffect(() => {
      const mf = mathfieldRef.current;
      if (!mf) return;
      const currentMfValue = mf.getValue('latex');
      if (currentMfValue !== value) {
        suppressNextInputRef.current = true;
        mf.setValue(value, { silenceNotifications: true });
        suppressNextInputRef.current = false;
      }
    }, [value]);

    // Configure Mathfield properties & event listeners once mounted
    useEffect(() => {
      const mf = mathfieldRef.current;
      if (!mf) return;

      mf.smartFence = true;
      mf.smartSuperscript = true;
      mf.smartMode = false;
      mf.mathVirtualKeyboardPolicy = 'manual';
      mf.letterShapeStyle = 'tex';
      mf.setValue(value, { silenceNotifications: true });

      const handleInput = () => {
        if (suppressNextInputRef.current) return;
        const nextVal = mf.getValue('latex');
        onChange(nextVal);
      };

      const handleFocus = () => {
        onFocusCanvas?.();
      };

      const handleVkToggle = () => {
        setVkVisible(Boolean(window.mathVirtualKeyboard?.visible));
      };

      mf.addEventListener('input', handleInput);
      mf.addEventListener('focus', handleFocus);
      window.mathVirtualKeyboard?.addEventListener(
        'virtual-keyboard-toggle',
        handleVkToggle,
      );

      return () => {
        mf.removeEventListener('input', handleInput);
        mf.removeEventListener('focus', handleFocus);
        window.mathVirtualKeyboard?.removeEventListener(
          'virtual-keyboard-toggle',
          handleVkToggle,
        );
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useImperativeHandle(ref, () => ({
      insertLatex: (latex: string, replaceAll = false) => {
        const mf = mathfieldRef.current;
        if (!mf) return;
        mf.focus();
        if (replaceAll) {
          mf.executeCommand('selectAll');
        }
        mf.insert(latex, {
          insertionMode: 'replaceSelection',
          selectionMode: 'placeholder',
          focus: true,
        });
        onChange(mf.getValue('latex'));
      },
      undo: () => {
        const mf = mathfieldRef.current;
        if (!mf) return;
        mf.executeCommand('undo');
        onChange(mf.getValue('latex'));
      },
      redo: () => {
        const mf = mathfieldRef.current;
        if (!mf) return;
        mf.executeCommand('redo');
        onChange(mf.getValue('latex'));
      },
      clear: () => {
        const mf = mathfieldRef.current;
        if (!mf) return;
        mf.setValue('', { silenceNotifications: true });
        mf.focus();
        onChange('');
      },
      focus: () => {
        mathfieldRef.current?.focus();
      },
    }));

    const toggleVirtualKeyboard = () => {
      const mf = mathfieldRef.current;
      if (!mf || !window.mathVirtualKeyboard) return;
      if (window.mathVirtualKeyboard.visible) {
        window.mathVirtualKeyboard.hide();
      } else {
        mf.focus();
        window.mathVirtualKeyboard.show();
      }
    };

    const zoomScale = ZOOM_LEVELS[zoomIndex];

    return (
      <section
        aria-label="Interactive visual equation canvas"
        className="flex-1 min-h-0 rounded-[20px] bg-[var(--m3-surface)] border border-[var(--m3-border)] px-3 py-2 flex flex-col gap-1.5"
      >
        {/* Compact Canvas Toolbar */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-xs sm:text-sm font-semibold text-[var(--m3-text)] whitespace-nowrap">
              Visual Equation Canvas
            </h2>
            <span aria-hidden="true" className="hidden md:inline text-xs text-[var(--m3-text-muted)]">
              ·
            </span>
            <span className="hidden md:inline text-[11px] text-[var(--m3-text-muted)] truncate">
              Click terms to edit or type <code className="font-mono">/</code> for fractions
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                mathfieldRef.current?.executeCommand('undo');
                if (mathfieldRef.current) onChange(mathfieldRef.current.getValue('latex'));
              }}
              aria-label="Undo edit"
              title="Undo (Ctrl+Z)"
              className="h-7 px-2.5 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] text-[var(--m3-text)] inline-flex items-center gap-1 text-[11px] font-medium transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                mathfieldRef.current?.executeCommand('redo');
                if (mathfieldRef.current) onChange(mathfieldRef.current.getValue('latex'));
              }}
              aria-label="Redo edit"
              title="Redo (Ctrl+Y)"
              className="h-7 px-2.5 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] text-[var(--m3-text)] inline-flex items-center gap-1 text-[11px] font-medium transition-colors"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Redo</span>
            </button>

            <div className="h-4 w-px bg-[var(--m3-border)] mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
              disabled={zoomIndex === 0}
              aria-label="Zoom out equation"
              title="Zoom out"
              className="h-7 w-7 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] disabled:opacity-40 text-[var(--m3-text)] inline-flex items-center justify-center transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono tabular-nums text-[var(--m3-text-muted)] w-10 text-center">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoomIndex((i) => Math.min(ZOOM_LEVELS.length - 1, i + 1))
              }
              disabled={zoomIndex === ZOOM_LEVELS.length - 1}
              aria-label="Zoom in equation"
              title="Zoom in"
              className="h-7 w-7 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] disabled:opacity-40 text-[var(--m3-text)] inline-flex items-center justify-center transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-px bg-[var(--m3-border)] mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={toggleVirtualKeyboard}
              aria-pressed={vkVisible}
              aria-label="Toggle math virtual keyboard"
              title="Toggle math virtual keyboard"
              className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                vkVisible
                  ? 'bg-[var(--m3-accent-soft)] text-[var(--m3-accent-text)]'
                  : 'bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] text-[var(--m3-text)]'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Keypad</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!mathfieldRef.current) return;
                mathfieldRef.current.setValue('', { silenceNotifications: true });
                mathfieldRef.current.focus();
                onChange('');
              }}
              aria-label="Clear equation canvas"
              title="Clear equation"
              className="h-7 px-2.5 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-rose-500/15 hover:text-rose-500 text-[var(--m3-text-muted)] inline-flex items-center gap-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* MathLive WYSIWYG Field */}
        <div
          data-testid="visual-canvas-surface"
          onMouseDown={() => onFocusCanvas?.()}
          style={{
            ['--mechtex-canvas-size' as string]: `${1.65 * zoomScale}rem`,
          }}
          className="flex-1 min-h-0 rounded-2xl bg-[var(--m3-surface-elevated)] border border-[var(--m3-border)] focus-within:border-indigo-500/60 transition-colors flex items-center justify-center overflow-auto mechtex-scroll px-2 py-1"
        >
          <math-field
            ref={mathfieldRef}
            aria-label="Visual LaTeX equation editor"
          />
        </div>
      </section>
    );
  },
);
