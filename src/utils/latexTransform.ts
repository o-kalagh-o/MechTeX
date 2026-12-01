export type MatrixEnv = 'bmatrix' | 'pmatrix' | 'vmatrix' | 'Vmatrix' | 'Bmatrix';

export type CopyMode = 'raw' | 'inline' | 'block';

export interface LatexToken {
  type: 'command' | 'brace' | 'operator' | 'number' | 'comment' | 'text';
  value: string;
}

export interface EquationHistoryItem {
  id: string;
  latex: string;
  label?: string;
  updatedAt: number;
  favorite: boolean;
}

export const HISTORY_LIMIT = 50;

/**
 * Converts a MathLive insertion template (using `#@` and `#?`) into a valid
 * KaTeX display string with clean placeholder squares for toolbar button previews.
 */
export function formatInsertToDisplayLatex(template: string): string {
  return template
    .replace(/#@/g, '\\square')
    .replace(/#\?/g, '\\square');
}

/**
 * Converts a MathLive insertion template into a clean, readable LaTeX command
 * string for tooltips and documentation (e.g. `\frac{#@}{#?}` -> `\frac{}{}`).
 */
export function formatInsertToCleanLatex(template: string): string {
  return template
    .replace(/#@/g, '')
    .replace(/#\?/g, '');
}

/**
 * Generates an N x M LaTeX matrix string (1..6 rows x 1..6 cols) with the
 * requested matrix environment. When `withPlaceholders` is true, each cell
 * contains `#?` for MathLive placeholder jumping.
 */
export function buildMatrixLatex(
  rows: number,
  cols: number,
  env: MatrixEnv = 'bmatrix',
  withPlaceholders = true,
): string {
  const safeRows = Math.max(1, Math.min(6, Math.round(rows)));
  const safeCols = Math.max(1, Math.min(6, Math.round(cols)));
  const cell = withPlaceholders ? '#?' : 'a';

  const rowStrings: string[] = [];
  for (let r = 0; r < safeRows; r++) {
    const cells: string[] = [];
    for (let c = 0; c < safeCols; c++) {
      if (withPlaceholders) {
        cells.push(cell);
      } else {
        cells.push(`a_{${r + 1}${c + 1}}`);
      }
    }
    rowStrings.push(cells.join(' & '));
  }

  return `\\begin{${env}}\n  ${rowStrings.join(' \\\\\n  ')}\n\\end{${env}}`;
}

/**
 * Formats a LaTeX expression for clipboard copy in raw, inline ($...$), or
 * display block ($$...$$) format.
 */
export function formatCopyOutput(latex: string, mode: CopyMode): string {
  const trimmed = latex.trim();
  if (!trimmed) {
    return '';
  }
  switch (mode) {
    case 'raw':
      return trimmed;
    case 'inline':
      return `$${trimmed}$`;
    case 'block':
      return `$$\n${trimmed}\n$$`;
  }
}

/**
 * Tokenizes a raw LaTeX string into syntax-highlighting spans.
 */
export function tokenizeLatex(latex: string): LatexToken[] {
  const tokens: LatexToken[] = [];
  let i = 0;

  while (i < latex.length) {
    const ch = latex[i];

    // Line comment starting with unescaped %
    if (ch === '%') {
      let end = latex.indexOf('\n', i);
      if (end === -1) end = latex.length;
      tokens.push({ type: 'comment', value: latex.slice(i, end) });
      i = end;
      continue;
    }

    // Backslash command or escaped symbol (e.g. \frac, \alpha, \\, \{, \,)
    if (ch === '\\') {
      if (i + 1 < latex.length && /[a-zA-Z]/.test(latex[i + 1])) {
        let end = i + 2;
        while (end < latex.length && /[a-zA-Z]/.test(latex[end])) {
          end++;
        }
        tokens.push({ type: 'command', value: latex.slice(i, end) });
        i = end;
      } else {
        const end = Math.min(i + 2, latex.length);
        tokens.push({ type: 'command', value: latex.slice(i, end) });
        i = end;
      }
      continue;
    }

    // Braces and brackets
    if (ch === '{' || ch === '}' || ch === '[' || ch === ']') {
      tokens.push({ type: 'brace', value: ch });
      i++;
      continue;
    }

    // Math operators and structural tokens
    if ('^_&=+-*/<>|!'.includes(ch)) {
      tokens.push({ type: 'operator', value: ch });
      i++;
      continue;
    }

    // Numeric literals
    if (/[0-9]/.test(ch)) {
      let end = i + 1;
      while (end < latex.length && /[0-9.]/.test(latex[end])) {
        end++;
      }
      tokens.push({ type: 'number', value: latex.slice(i, end) });
      i = end;
      continue;
    }

    // Plain text / whitespace run
    let end = i + 1;
    while (
      end < latex.length &&
      !'%\\{}[]^_&=+-*/<>|!0123456789'.includes(latex[end])
    ) {
      end++;
    }
    tokens.push({ type: 'text', value: latex.slice(i, end) });
    i = end;
  }

  return tokens;
}

/**
 * Adds or updates an equation in history, preserving favorite status and
 * enforcing the 50-item maximum (favorited items are preserved ahead of oldest
 * non-favorited entries when pruning).
 */
export function addEquationToHistory(
  history: EquationHistoryItem[],
  latex: string,
  now = Date.now(),
  label?: string,
): EquationHistoryItem[] {
  const normalized = latex.trim();
  if (!normalized) return history;

  const existing = history.find((item) => item.latex.trim() === normalized);
  const nextItem: EquationHistoryItem = {
    id: existing?.id ?? `eq-${now}-${Math.random().toString(36).slice(2, 7)}`,
    latex: normalized,
    label: label ?? existing?.label,
    updatedAt: now,
    favorite: existing?.favorite ?? false,
  };

  const remaining = history.filter((item) => item.latex.trim() !== normalized);
  const combined = [nextItem, ...remaining];

  if (combined.length <= HISTORY_LIMIT) {
    return combined;
  }

  const favorites = combined.filter((item) => item.favorite);
  const regular = combined.filter((item) => !item.favorite);
  const allowedRegular = Math.max(0, HISTORY_LIMIT - favorites.length);

  return [...favorites, ...regular.slice(0, allowedRegular)].sort(
    (a, b) => b.updatedAt - a.updatedAt,
  );
}

export function toggleFavoriteEquation(
  history: EquationHistoryItem[],
  id: string,
): EquationHistoryItem[] {
  return history.map((item) =>
    item.id === id ? { ...item, favorite: !item.favorite } : item,
  );
}

export function deleteHistoryEquation(
  history: EquationHistoryItem[],
  id: string,
): EquationHistoryItem[] {
  return history.filter((item) => item.id !== id);
}

export function filterHistoryEquations(
  history: EquationHistoryItem[],
  query: string,
  onlyFavorites: boolean,
): EquationHistoryItem[] {
  const q = query.trim().toLowerCase();
  return history.filter((item) => {
    if (onlyFavorites && !item.favorite) return false;
    if (!q) return true;
    return (
      item.latex.toLowerCase().includes(q) ||
      (item.label ? item.label.toLowerCase().includes(q) : false)
    );
  });
}
