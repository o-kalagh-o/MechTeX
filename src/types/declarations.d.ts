import type { DOMAttributes, DetailedHTMLProps } from 'react';
import type { MathfieldElement, MathfieldElementAttributes } from 'mathlive';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'math-field': DetailedHTMLProps<
        DOMAttributes<MathfieldElement> & Partial<MathfieldElementAttributes>,
        MathfieldElement
      >;
    }
  }
}

declare module 'mathjax-full/es5/tex-svg.js' {}

declare global {
  interface Window {
    MathJax?: {
      tex?: Record<string, unknown>;
      svg?: Record<string, unknown>;
      startup?: Record<string, unknown>;
      tex2svg?: (tex: string, options?: { display?: boolean }) => HTMLElement;
    };
  }
}
