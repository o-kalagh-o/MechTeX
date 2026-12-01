interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__?.invoke);
}

/**
 * Copies plain text (Raw / Inline / Block LaTeX) to the system clipboard.
 */
export async function copyTextToClipboard(text: string): Promise<void> {
  if (!text) return;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fallback below if Clipboard API is restricted in headless/iframe contexts
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

/**
 * Copies MathML markup so Microsoft Word Equation Editor converts it directly
 * on Ctrl+V, while keeping a clean MathML plain-text fallback.
 */
export async function copyMathMLToClipboard(mathml: string): Promise<void> {
  if (!mathml) return;

  if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    try {
      const htmlWrapped = `<html><body><!--StartFragment-->${mathml}<!--EndFragment--></body></html>`;
      const item = new ClipboardItem({
        'text/plain': new Blob([mathml], { type: 'text/plain' }),
        'text/html': new Blob([htmlWrapped], { type: 'text/html' }),
      });
      await navigator.clipboard.write([item]);
      return;
    } catch {
      // Fallback to plain MathML text copy
    }
  }

  await copyTextToClipboard(mathml);
}

/**
 * Saves an exported PNG or SVG blob either via Tauri native save command or
 * browser file download.
 */
export async function saveExportBlob(blob: Blob, filename: string): Promise<string> {
  if (isTauriRuntime() && window.__TAURI_INTERNALS__) {
    try {
      const arrayBuffer = await blob.arrayBuffer();
      const bytes = Array.from(new Uint8Array(arrayBuffer));
      const savedPath = await window.__TAURI_INTERNALS__.invoke<string>('save_export_file', {
        filename,
        bytes,
      });
      return savedPath;
    } catch {
      // Fall back to standard browser download if dialog cancelled or unavailable
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
