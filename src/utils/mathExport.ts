import { convertLatexToMathMl } from 'mathlive';
import './initMathJax';
import 'mathjax-full/es5/tex-svg.js';

export type ExportDpi = 300 | 600;
export type ExportBackground = 'transparent' | 'light' | 'dark';

export interface ExportRenderOptions {
  color?: string;
  background: ExportBackground;
  dpi: ExportDpi;
  paddingPx?: number;
}

/**
 * Converts LaTeX into clean MathML ready to paste directly into Microsoft Word
 * Equation Editor via Ctrl+V.
 */
export function convertToMathML(latex: string): string {
  const trimmed = latex.trim();
  if (!trimmed) return '';
  const body = convertLatexToMathMl(trimmed).trim();
  if (body.startsWith('<math')) {
    if (body.includes('xmlns=')) return body;
    return body.replace(
      '<math',
      '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"',
    );
  }
  return `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">${body}</math>`;
}

/**
 * Renders a LaTeX equation to a standalone, self-contained vector SVG string
 * using MathJax's browser-bundled offline TeX->SVG path compiler.
 */
export function renderLatexToVectorSvg(
  latex: string,
  options: { color?: string; background?: ExportBackground; paddingPx?: number } = {},
): { svgString: string; widthPx: number; heightPx: number } {
  const trimmed = latex.trim() || '\\; ';
  const tex2svg = window.MathJax?.tex2svg;
  if (!tex2svg) {
    throw new Error('Offline SVG math renderer is still initializing.');
  }

  const container = tex2svg(trimmed, { display: true });
  const svgEl = container.querySelector('svg');

  if (!svgEl) {
    throw new Error('Failed to generate vector SVG from LaTeX expression.');
  }

  const rawWidthAttr = svgEl.getAttribute('width') ?? '10ex';
  const rawHeightAttr = svgEl.getAttribute('height') ?? '4ex';
  const pxPerEx = 11;
  const parseEx = (val: string, fallback: number) => {
    const num = parseFloat(val);
    if (Number.isNaN(num)) return fallback;
    return val.endsWith('ex') ? num * pxPerEx : num;
  };

  const innerWidthPx = Math.max(16, Math.ceil(parseEx(rawWidthAttr, 120)));
  const innerHeightPx = Math.max(16, Math.ceil(parseEx(rawHeightAttr, 44)));
  const padding = options.paddingPx ?? 24;
  const totalWidth = innerWidthPx + padding * 2;
  const totalHeight = innerHeightPx + padding * 2;

  const fgColor =
    options.color ??
    (options.background === 'dark' ? '#f8fafc' : '#0f172a');

  const viewBox = svgEl.getAttribute('viewBox') ?? `0 0 ${innerWidthPx} ${innerHeightPx}`;
  const innerContent = svgEl.innerHTML;

  const bgRect =
    options.background === 'light'
      ? `<rect width="100%" height="100%" fill="#ffffff" rx="12" />`
      : options.background === 'dark'
        ? `<rect width="100%" height="100%" fill="#0e1118" rx="12" />`
        : '';

  const standaloneSvg = [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"`,
    `  width="${totalWidth}" height="${totalHeight}" viewBox="0 0 ${totalWidth} ${totalHeight}"`,
    `  role="img" aria-label="MechTeX Equation">`,
    bgRect,
    `  <svg x="${padding}" y="${padding}" width="${innerWidthPx}" height="${innerHeightPx}" viewBox="${viewBox}" style="color: ${fgColor};" fill="currentColor" stroke="currentColor">`,
    `    ${innerContent}`,
    `  </svg>`,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    svgString: standaloneSvg,
    widthPx: totalWidth,
    heightPx: totalHeight,
  };
}

export async function exportEquationAsSvg(
  latex: string,
  options: Pick<ExportRenderOptions, 'background' | 'color' | 'paddingPx'>,
): Promise<{ blob: Blob; svgString: string; widthPx: number; heightPx: number }> {
  const { svgString, widthPx, heightPx } = renderLatexToVectorSvg(latex, options);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  return { blob, svgString, widthPx, heightPx };
}

export async function exportEquationAsPng(
  latex: string,
  options: ExportRenderOptions,
): Promise<{ blob: Blob; widthPx: number; heightPx: number }> {
  const { svgString, widthPx, heightPx } = renderLatexToVectorSvg(latex, {
    color: options.color,
    background: options.background,
    paddingPx: options.paddingPx ?? 24,
  });

  // 96 CSS DPI baseline -> scale factor = dpi / 96 (300 DPI = 3.125x, 600 DPI = 6.25x)
  const scale = options.dpi / 96;
  const targetWidth = Math.max(1, Math.round(widthPx * scale));
  const targetHeight = Math.max(1, Math.round(heightPx * scale));

  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG equation.'));
      image.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable.');
    }

    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error('Canvas PNG encoding failed.'));
      }, 'image/png');
    });

    return { blob, widthPx: targetWidth, heightPx: targetHeight };
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
