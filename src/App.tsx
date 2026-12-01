import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Download,
  History,
  Keyboard,
  Moon,
  Sun,
} from 'lucide-react';
import { DEFAULT_EQUATION, type SymbolItem } from './data/symbolLibrary';
import {
  addEquationToHistory,
  deleteHistoryEquation,
  formatCopyOutput,
  formatInsertToCleanLatex,
  toggleFavoriteEquation,
  type CopyMode,
  type EquationHistoryItem,
} from './utils/latexTransform';
import { convertToMathML } from './utils/mathExport';
import {
  copyMathMLToClipboard,
  copyTextToClipboard,
} from './utils/platformBridge';
import { SymbolRibbon } from './components/SymbolRibbon';
import {
  VisualCanvas,
  type VisualCanvasHandle,
} from './components/VisualCanvas';
import {
  LatexCodeEditor,
  type LatexCodeEditorHandle,
} from './components/LatexCodeEditor';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ExportModal } from './components/ExportModal';
import { ShortcutsModal } from './components/ShortcutsModal';

const STORAGE_HISTORY_KEY = 'mechtex_studio_history_v1';
const STORAGE_THEME_KEY = 'mechtex_studio_theme_v1';

const SEED_HISTORY: EquationHistoryItem[] = [
  {
    id: 'seed-ode',
    latex: DEFAULT_EQUATION,
    label: 'Damped Vibration ODE',
    updatedAt: 1764576000000,
    favorite: true,
  },
  {
    id: 'seed-state-space',
    latex:
      '\\dot{\\mathbf{x}} = \\mathbf{A}\\mathbf{x} + \\mathbf{B}\\mathbf{u}, \\quad \\mathbf{y} = \\mathbf{C}\\mathbf{x} + \\mathbf{D}\\mathbf{u}',
    label: 'State-Space System',
    updatedAt: 1764575900000,
    favorite: true,
  },
  {
    id: 'seed-transfer',
    latex:
      'G(s) = \\frac{Y(s)}{U(s)} = \\frac{\\omega_n^2}{s^2 + 2\\zeta\\omega_n s + \\omega_n^2}',
    label: '2nd-Order Transfer Function',
    updatedAt: 1764575800000,
    favorite: false,
  },
];

function loadInitialHistory(): EquationHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return SEED_HISTORY;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return SEED_HISTORY;
  } catch {
    return SEED_HISTORY;
  }
}

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const canvasRef = useRef<VisualCanvasHandle | null>(null);
  const latexEditorRef = useRef<LatexCodeEditorHandle | null>(null);
  const lastFocusedPaneRef = useRef<'latex' | 'visual'>('latex');

  const [latex, setLatex] = useState<string>(DEFAULT_EQUATION);
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [history, setHistory] = useState<EquationHistoryItem[]>(loadInitialHistory);
  const [historyOpen, setHistoryOpen] = useState<boolean>(true);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState<boolean>(false);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const snackbarTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const historyDebounceRef = useRef<number | null>(null);

  // Sync HTML .dark class and persist theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage quota restrictions
    }
  }, [theme]);

  // Persist history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota restrictions
    }
  }, [history]);

  // Debounced auto-save of edited equations into history
  useEffect(() => {
    if (!latex.trim()) return;
    if (historyDebounceRef.current) {
      window.clearTimeout(historyDebounceRef.current);
    }
    historyDebounceRef.current = window.setTimeout(() => {
      setHistory((prev) => addEquationToHistory(prev, latex));
    }, 1400);

    return () => {
      if (historyDebounceRef.current) {
        window.clearTimeout(historyDebounceRef.current);
      }
    };
  }, [latex]);

  const showSnackbar = useCallback((message: string, targetKey?: string) => {
    setSnackbar(message);
    if (snackbarTimerRef.current) {
      window.clearTimeout(snackbarTimerRef.current);
    }
    snackbarTimerRef.current = window.setTimeout(() => {
      setSnackbar(null);
    }, 2600);

    if (targetKey) {
      setCopiedTarget(targetKey);
      if (copiedTimerRef.current) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedTarget(null);
      }, 1600);
    }
  }, []);

  const recordNow = useCallback((eq: string) => {
    if (!eq.trim()) return;
    setHistory((prev) => addEquationToHistory(prev, eq));
  }, []);

  const handleCopyLatex = useCallback(
    async (mode: CopyMode) => {
      const formatted = formatCopyOutput(latex, mode);
      if (!formatted) return;
      await copyTextToClipboard(formatted);
      recordNow(latex);

      const labelMap: Record<CopyMode, string> = {
        raw: 'Copied Raw LaTeX to clipboard',
        inline: 'Copied Inline LaTeX ($...$) to clipboard',
        block: 'Copied Block LaTeX ($$...$$) to clipboard',
      };
      showSnackbar(labelMap[mode], mode);
    },
    [latex, recordNow, showSnackbar],
  );

  const handleCopyMathML = useCallback(async () => {
    if (!latex.trim()) return;
    const mathml = convertToMathML(latex);
    await copyMathMLToClipboard(mathml);
    recordNow(latex);
    showSnackbar('Copied MathML — paste directly into Word (Ctrl+V)', 'mathml');
  }, [latex, recordNow, showSnackbar]);

  const handleSaveFavorite = useCallback(() => {
    const trimmed = latex.trim();
    if (!trimmed) return;
    setHistory((prev) => {
      const updated = addEquationToHistory(prev, trimmed);
      const match = updated.find((item) => item.latex === trimmed);
      if (!match) return updated;
      const nextFav = !match.favorite;
      showSnackbar(
        nextFav ? 'Starred equation to Favorites' : 'Removed from Favorites',
      );
      return toggleFavoriteEquation(updated, match.id);
    });
  }, [latex, showSnackbar]);

  const isCurrentStarred = useMemo(() => {
    const trimmed = latex.trim();
    if (!trimmed) return false;
    return history.some((item) => item.latex === trimmed && item.favorite);
  }, [history, latex]);

  // Global keyboard shortcuts: Ctrl+Enter (Raw LaTeX), Ctrl+Shift+C (Inline $...$)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        void handleCopyLatex('raw');
      } else if (e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        void handleCopyLatex('inline');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCopyLatex]);

  const handleInsertSymbol = useCallback(
    (item: SymbolItem, replaceAll = false) => {
      if (replaceAll || item.isTemplate) {
        const clean = item.cleanLatex ?? formatInsertToCleanLatex(item.insertLatex);
        setLatex(clean);
        latexEditorRef.current?.focus();
        return;
      }

      if (lastFocusedPaneRef.current === 'visual') {
        canvasRef.current?.insertLatex(item.insertLatex, false);
      } else {
        const clean = item.cleanLatex ?? formatInsertToCleanLatex(item.insertLatex);
        latexEditorRef.current?.insertSnippet(clean);
      }
    },
    [],
  );

  const handleSelectHistory = useCallback((eqLatex: string) => {
    setLatex(eqLatex);
    setMobileHistoryOpen(false);
    canvasRef.current?.focus();
  }, []);

  const handleClearNonStarred = useCallback(() => {
    setHistory((prev) => prev.filter((item) => item.favorite));
    showSnackbar('Cleared unstarred history equations');
  }, [showSnackbar]);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[var(--m3-bg)] text-[var(--m3-text)] transition-colors">
      {/* Compact 3-Zone Top App Bar */}
      <header className="h-12 px-3 sm:px-5 shrink-0 bg-[var(--m3-bg)] border-b border-[var(--m3-border)] flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Mark */}
        <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-4 h-4"
              aria-hidden="true"
            >
              <path
                d="M7 19c1.5 0 2.4-1.3 3-4l2-9c.6-2.7 1.5-4 3-4 1.1 0 1.8.6 2 1.3M6 12h6M15.5 14.5l4 4m0-4l-4 4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="text-sm sm:text-base font-bold tracking-tight text-[var(--m3-text)]">
            MechTeX Studio
          </span>
        </div>

        {/* Zone 2: Single-line Utility Controls */}
        <nav
          aria-label="Workspace controls"
          className="flex items-center gap-1.5 sm:gap-2.5"
        >
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileHistoryOpen(true);
              } else {
                setHistoryOpen((prev) => !prev);
              }
            }}
            aria-label="Toggle equation history"
            aria-pressed={historyOpen}
            className={`h-8 px-2.5 sm:px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              historyOpen
                ? 'bg-[var(--m3-accent-soft)] text-[var(--m3-accent-text)]'
                : 'bg-[var(--m3-surface)] border border-[var(--m3-border)] text-[var(--m3-text)] hover:bg-[var(--m3-surface-elevated)]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">History</span>
          </button>

          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Keyboard shortcuts"
            className="h-8 px-2.5 sm:px-3 rounded-full bg-[var(--m3-surface)] border border-[var(--m3-border)] hover:bg-[var(--m3-surface-elevated)] text-[var(--m3-text)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Shortcuts</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="h-8 px-2.5 sm:px-3 rounded-full bg-[var(--m3-surface)] border border-[var(--m3-border)] hover:bg-[var(--m3-surface-elevated)] text-[var(--m3-text)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-indigo-600" />
            )}
            <span className="hidden sm:inline">
              {theme === 'dark' ? 'Light' : 'Dark'}
            </span>
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            disabled={!latex.trim()}
            aria-label="Export equation"
            className="h-8 px-3 sm:px-4 rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </header>

      {/* Main Single-Viewport 3-Tier Workspace + Optional History Side Rail */}
      <main className="flex-1 min-h-0 w-full max-w-[1920px] mx-auto px-3 sm:px-4 py-2.5 flex gap-3 items-stretch overflow-hidden">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2">
          {/* Tier 1: Unified Compact 2-Row Symbol & Template Ribbon */}
          <SymbolRibbon onInsertSymbol={handleInsertSymbol} />

          {/* Tier 2 + Tier 3: Proportional Visual Canvas & Raw LaTeX Code Editor */}
          <div className="flex-1 min-h-0 flex flex-col gap-2">
            <VisualCanvas
              ref={canvasRef}
              value={latex}
              onChange={setLatex}
              onFocusCanvas={() => {
                lastFocusedPaneRef.current = 'visual';
              }}
            />

            <LatexCodeEditor
              ref={latexEditorRef}
              value={latex}
              onChange={setLatex}
              onFocusEditor={() => {
                lastFocusedPaneRef.current = 'latex';
              }}
              onCopyLatex={handleCopyLatex}
              onCopyMathML={handleCopyMathML}
              onSaveFavorite={handleSaveFavorite}
              onOpenExport={() => setExportOpen(true)}
              isStarred={isCurrentStarred}
              copiedTarget={copiedTarget}
            />
          </div>
        </div>

        {/* Desktop History & Favorites Side Panel */}
        {historyOpen && (
          <div className="hidden lg:block w-[272px] xl:w-[300px] shrink-0 h-full min-h-0">
            <HistoryDrawer
              items={history}
              activeLatex={latex}
              onSelectEquation={handleSelectHistory}
              onToggleFavorite={(id) =>
                setHistory((prev) => toggleFavoriteEquation(prev, id))
              }
              onDeleteItem={(id) =>
                setHistory((prev) => deleteHistoryEquation(prev, id))
              }
              onClearNonStarred={handleClearNonStarred}
            />
          </div>
        )}
      </main>

      {/* Mobile Slide-Over History Drawer */}
      <AnimatePresence>
        {mobileHistoryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 lg:hidden bg-black/50 backdrop-blur-xs flex justify-end"
            onClick={() => setMobileHistoryOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm h-full p-3 bg-[var(--m3-bg)]"
            >
              <HistoryDrawer
                items={history}
                activeLatex={latex}
                onSelectEquation={handleSelectHistory}
                onToggleFavorite={(id) =>
                  setHistory((prev) => toggleFavoriteEquation(prev, id))
                }
                onDeleteItem={(id) =>
                  setHistory((prev) => deleteHistoryEquation(prev, id))
                }
                onClearNonStarred={handleClearNonStarred}
                onCloseMobile={() => setMobileHistoryOpen(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Export Dialog */}
      {exportOpen && (
        <ExportModal
          latex={latex}
          onClose={() => setExportOpen(false)}
          onExportSuccess={(msg) => showSnackbar(msg)}
        />
      )}

      {/* Shortcuts Dialog */}
      {shortcutsOpen && (
        <ShortcutsModal onClose={() => setShortcutsOpen(false)} />
      )}

      {/* Expressive Floating Snackbar */}
      <AnimatePresence>
        {snackbar && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 dark:bg-indigo-950 text-white border border-white/10 shadow-2xl flex items-center gap-2 text-xs font-medium whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{snackbar}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
