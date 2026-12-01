import { useMemo, useState } from 'react';
import { Download, FileImage, FileCode, X } from 'lucide-react';
import {
  exportEquationAsPng,
  exportEquationAsSvg,
  renderLatexToVectorSvg,
  type ExportBackground,
  type ExportDpi,
} from '../utils/mathExport';
import { saveExportBlob } from '../utils/platformBridge';

interface ExportModalProps {
  latex: string;
  onClose: () => void;
  onExportSuccess: (message: string) => void;
}

export function ExportModal({
  latex,
  onClose,
  onExportSuccess,
}: ExportModalProps) {
  const [dpi, setDpi] = useState<ExportDpi>(300);
  const [background, setBackground] = useState<ExportBackground>('transparent');
  const [exporting, setExporting] = useState<'png' | 'svg' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const preview = useMemo(() => {
    try {
      const color = background === 'dark' ? '#f8fafc' : '#0f172a';
      return {
        ...renderLatexToVectorSvg(latex, {
          color,
          background,
          paddingPx: 24,
        }),
        error: null as string | null,
      };
    } catch (err) {
      return {
        svgString: '',
        widthPx: 0,
        heightPx: 0,
        error: err instanceof Error ? err.message : 'Unable to render equation.',
      };
    }
  }, [latex, background]);

  const pngDimensions = useMemo(() => {
    const scale = dpi / 96;
    return {
      w: Math.round(preview.widthPx * scale),
      h: Math.round(preview.heightPx * scale),
    };
  }, [preview.widthPx, preview.heightPx, dpi]);

  const handleDownloadPng = async () => {
    setErrorMsg(null);
    setExporting('png');
    try {
      const color = background === 'dark' ? '#f8fafc' : '#0f172a';
      const { blob, widthPx, heightPx } = await exportEquationAsPng(latex, {
        dpi,
        background,
        color,
        paddingPx: 24,
      });
      const saved = await saveExportBlob(blob, `mechtex-equation-${dpi}dpi.png`);
      if (!saved) return;
      onExportSuccess(`Exported ${dpi} DPI PNG (${widthPx}×${heightPx}px)`);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PNG export failed.');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadSvg = async () => {
    setErrorMsg(null);
    setExporting('svg');
    try {
      const color = background === 'dark' ? '#f8fafc' : '#0f172a';
      const { blob } = await exportEquationAsSvg(latex, {
        background,
        color,
        paddingPx: 24,
      });
      const saved = await saveExportBlob(blob, 'mechtex-equation.svg');
      if (!saved) return;
      onExportSuccess('Exported crisp vector SVG');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'SVG export failed.');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-[28px] bg-[var(--m3-surface)] border border-[var(--m3-border)] shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="export-dialog-title"
              className="text-lg font-semibold text-[var(--m3-text)]"
            >
              Export Equation Asset
            </h2>
            <p className="text-xs text-[var(--m3-text-muted)] mt-0.5">
              Offline vector SVG paths & print-ready high-DPI PNG rasterization
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="h-9 w-9 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] text-[var(--m3-text)] inline-flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Vector Preview */}
        <div
          className={`rounded-2xl border border-[var(--m3-border)] min-h-[140px] flex items-center justify-center p-4 overflow-auto mechtex-scroll ${
            background === 'transparent'
              ? 'bg-[repeating-conic-gradient(#cbd5e1_0%_25%,#f8fafc_0%_50%)] bg-[length:16px_16px]'
              : background === 'light'
                ? 'bg-white'
                : 'bg-[#0e1118]'
          }`}
        >
          {preview.error ? (
            <p className="text-xs text-rose-500">{preview.error}</p>
          ) : (
            <div
              className="max-w-full"
              dangerouslySetInnerHTML={{ __html: preview.svgString }}
            />
          )}
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="block text-xs font-semibold text-[var(--m3-text)] mb-2">
              Background Surface
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--m3-surface-elevated)]">
              {(['transparent', 'light', 'dark'] as const).map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setBackground(bg)}
                  className={`h-8 rounded-full text-xs font-medium capitalize transition-colors ${
                    background === bg
                      ? 'bg-[var(--m3-surface)] text-[var(--m3-text)] shadow-xs'
                      : 'text-[var(--m3-text-muted)] hover:text-[var(--m3-text)]'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[var(--m3-text)] mb-2">
              PNG Resolution
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--m3-surface-elevated)]">
              {([300, 600] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setDpi(val)}
                  className={`h-8 rounded-full text-xs font-mono tabular-nums font-medium transition-colors ${
                    dpi === val
                      ? 'bg-[var(--m3-surface)] text-[var(--m3-text)] shadow-xs'
                      : 'text-[var(--m3-text-muted)] hover:text-[var(--m3-text)]'
                  }`}
                >
                  {val} DPI
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[var(--m3-text-muted)] px-1">
          <span>Output dimensions</span>
          <span className="font-mono tabular-nums">
            SVG {preview.widthPx}×{preview.heightPx}px · PNG {pngDimensions.w}×
            {pngDimensions.h}px
          </span>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs text-rose-500 px-1">
            {errorMsg}
          </p>
        )}

        {/* Download Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[var(--m3-border)]">
          <button
            type="button"
            onClick={handleDownloadSvg}
            disabled={Boolean(preview.error) || exporting !== null}
            className="h-10 px-5 rounded-full bg-[var(--m3-surface-elevated)] hover:bg-[var(--m3-surface-hover)] text-[var(--m3-text)] text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-40"
          >
            <FileCode className="w-4 h-4 text-[var(--m3-accent)]" />
            <span>{exporting === 'svg' ? 'Exporting SVG...' : 'Download Vector SVG'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={Boolean(preview.error) || exporting !== null}
            className="h-10 px-5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-40"
          >
            {exporting === 'png' ? (
              <Download className="w-4 h-4 animate-bounce" />
            ) : (
              <FileImage className="w-4 h-4" />
            )}
            <span>{exporting === 'png' ? 'Rendering PNG...' : `Download ${dpi} DPI PNG`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
