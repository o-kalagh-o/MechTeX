export interface PredictorEntry {
  id: string;
  /** Full LaTeX snippet inserted into editor (e.g. `\frac{}{}`) */
  snippet: string;
  /** Human-readable name (e.g. `Fraction`) */
  label: string;
  /** LaTeX rendered in KaTeX preview (uses `\square` for empty placeholders) */
  previewLatex: string;
  /** Optional extra keywords for fuzzy matching */
  keywords?: string;
}

export interface CommandQueryMatch {
  query: string;
  start: number;
  end: number;
}

export interface TextEditResult {
  nextValue: string;
  nextCaret: number;
}

/**
 * Known LaTeX macros that automatically expand braces on Space or Enter when Auto {} mode is active.
 */
export const AUTO_EXPAND_MACROS: Record<string, string> = {
  '\\frac': '\\frac{}{}',
  '\\dfrac': '\\dfrac{}{}',
  '\\tfrac': '\\tfrac{}{}',
  '\\sqrt': '\\sqrt{}',
  '\\int': '\\int_{}^{}',
  '\\iint': '\\iint_{}',
  '\\iiint': '\\iiint_{}',
  '\\oint': '\\oint_{}',
  '\\sum': '\\sum_{i=1}^{n} ',
  '\\prod': '\\prod_{i=1}^{n} ',
  '\\lim': '\\lim_{x \\to \\infty} ',
  '\\dot': '\\dot{}',
  '\\ddot': '\\ddot{}',
  '\\dddot': '\\dddot{}',
  '\\vec': '\\vec{}',
  '\\hat': '\\hat{}',
  '\\bar': '\\bar{}',
  '\\tilde': '\\tilde{}',
  '\\mathbf': '\\mathbf{}',
  '\\boldsymbol': '\\boldsymbol{}',
  '\\overline': '\\overline{}',
  '\\underline': '\\underline{}',
  '\\binom': '\\binom{}{}',
  '\\operatorname': '\\operatorname{}',
};

const BRACKET_PAIRS: Record<string, string> = {
  '(': ')',
  '[': ']',
  '{': '}',
  '|': '|',
};

const CLOSING_BRACKETS = new Set([')', ']', '}', '|']);

/**
 * Detects if the cursor is currently typing a `\command` token (e.g. `\`, `\fra`, `\pa`).
 * Ignores escaped linebreaks `\\` (even number of consecutive backslashes before cursor).
 */
export function findLatexCommandQuery(
  value: string,
  caret: number,
): CommandQueryMatch | null {
  const safeCaret = Math.max(0, Math.min(caret, value.length));
  let i = safeCaret - 1;
  while (i >= 0 && /[a-zA-Z]/.test(value[i])) {
    i--;
  }
  if (i < 0 || value[i] !== '\\') {
    return null;
  }

  // Count consecutive backslashes ending at i. Odd count => real LaTeX command; even => `\\` linebreak.
  let bsCount = 0;
  let j = i;
  while (j >= 0 && value[j] === '\\') {
    bsCount++;
    j--;
  }
  if (bsCount % 2 === 0) {
    return null;
  }

  // Do not trigger if the token immediately after the caret continues an identifier
  if (safeCaret < value.length && /[a-zA-Z]/.test(value[safeCaret])) {
    return null;
  }

  return {
    query: value.slice(i + 1, safeCaret),
    start: i,
    end: safeCaret,
  };
}

/**
 * Filters and ranks LaTeX predictor items based on the command fragment typed after `\`.
 */
export function filterPredictorItems(
  items: PredictorEntry[],
  query: string,
  limit = 10,
): PredictorEntry[] {
  const q = query.toLowerCase();
  if (!q) {
    return items.slice(0, limit);
  }

  const scored: { item: PredictorEntry; score: number; index: number }[] = [];

  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    const cmdRaw = item.snippet.startsWith('\\')
      ? item.snippet.slice(1).toLowerCase()
      : item.snippet.toLowerCase();
    // Extract bare command name e.g. `frac` from `frac{}{}`
    const cmdNameMatch = cmdRaw.match(/^([a-zA-Z]+)/);
    const cmdName = cmdNameMatch ? cmdNameMatch[1] : cmdRaw;
    const labelLower = item.label.toLowerCase();
    const keywordsLower = (item.keywords ?? '').toLowerCase();

    let score = 0;
    if (cmdName === q) {
      score = 1000;
    } else if (cmdName.startsWith(q)) {
      score = 700 - (cmdName.length - q.length);
    } else if (cmdRaw.startsWith(q)) {
      score = 500;
    } else if (cmdRaw.includes(q)) {
      score = 320;
    } else if (labelLower.startsWith(q)) {
      score = 220;
    } else if (labelLower.includes(q) || keywordsLower.includes(q)) {
      score = 140;
    }

    if (score > 0) {
      scored.push({ item, score, index });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * Computes caret placement inside the first `{}` placeholder (or `|  |` / end of snippet).
 */
export function getFirstPlaceholderOffset(snippet: string): number {
  const emptyBraceIdx = snippet.indexOf('{}');
  if (emptyBraceIdx !== -1) {
    return emptyBraceIdx + 1;
  }
  const emptyParenIdx = snippet.indexOf('()');
  if (emptyParenIdx !== -1) {
    return emptyParenIdx + 1;
  }
  const leftRightSpacesIdx = snippet.indexOf('\\left(  \\right)');
  if (leftRightSpacesIdx !== -1) {
    return leftRightSpacesIdx + '\\left( '.length;
  }
  const leftRightEmptyIdx = snippet.indexOf('\\left|\\right|');
  if (leftRightEmptyIdx !== -1) {
    return leftRightEmptyIdx + '\\left|'.length;
  }
  return snippet.length;
}

/**
 * Replaces the active `\query` range with the accepted predictor snippet and places caret inside the first `{}`.
 */
export function applyPredictorAccept(
  value: string,
  rangeStart: number,
  rangeEnd: number,
  snippet: string,
): TextEditResult {
  const nextValue =
    value.slice(0, rangeStart) + snippet + value.slice(rangeEnd);
  const offset = getFirstPlaceholderOffset(snippet);
  return {
    nextValue,
    nextCaret: rangeStart + offset,
  };
}

/**
 * Inserts a clean LaTeX snippet at the current selection and places caret inside the first `{}`.
 */
export function insertSnippetAtCaret(
  value: string,
  selStart: number,
  selEnd: number,
  snippet: string,
): TextEditResult {
  const safeStart = Math.max(0, Math.min(selStart, value.length));
  const safeEnd = Math.max(safeStart, Math.min(selEnd, value.length));
  const nextValue =
    value.slice(0, safeStart) + snippet + value.slice(safeEnd);
  const offset = getFirstPlaceholderOffset(snippet);
  return {
    nextValue,
    nextCaret: safeStart + offset,
  };
}

/**
 * Handles smart auto-closing brackets `(`, `[`, `{`, `|`, step-over closing characters,
 * and `\left(` -> `\left(  \right)` expansion.
 * Returns null if default browser handling should occur.
 */
export function handleSmartBracketInput(
  value: string,
  selStart: number,
  selEnd: number,
  key: string,
): TextEditResult | null {
  const before = value.slice(0, selStart);
  const selected = value.slice(selStart, selEnd);
  const after = value.slice(selEnd);

  // Special case: typing `(` right after `\left` expands to `\left(  \right)` with cursor centered inside
  if (key === '(' && selStart === selEnd && before.endsWith('\\left')) {
    const prefix = before.slice(0, before.length - '\\left'.length);
    const expanded = '\\left(  \\right)';
    return {
      nextValue: prefix + expanded + after,
      nextCaret: prefix.length + '\\left( '.length,
    };
  }

  // Step over closing bracket if no selection and next char already matches (check `|` step-over before opening `|`)
  if (selStart === selEnd && CLOSING_BRACKETS.has(key) && after[0] === key) {
    return {
      nextValue: value,
      nextCaret: selStart + 1,
    };
  }

  // Auto-close opening bracket or pipe
  if (key in BRACKET_PAIRS) {
    const close = BRACKET_PAIRS[key];
    if (selected.length > 0) {
      return {
        nextValue: before + key + selected + close + after,
        nextCaret: selStart + 1 + selected.length + 1,
      };
    }
    return {
      nextValue: before + key + close + after,
      nextCaret: selStart + 1,
    };
  }

  return null;
}

/**
 * Deletes both characters when pressing Backspace inside an empty pair (`()`, `[]`, `{}`, `||`).
 */
export function handleSmartBackspace(
  value: string,
  selStart: number,
  selEnd: number,
): TextEditResult | null {
  if (selStart !== selEnd || selStart <= 0 || selStart >= value.length) {
    return null;
  }
  const prev = value[selStart - 1];
  const next = value[selStart];
  if (BRACKET_PAIRS[prev] === next) {
    return {
      nextValue: value.slice(0, selStart - 1) + value.slice(selStart + 1),
      nextCaret: selStart - 1,
    };
  }
  return null;
}

/**
 * Expands a known macro immediately before the cursor (e.g. `\frac` -> `\frac{}{}`)
 * when Space or Enter is pressed in Auto {} mode.
 */
export function handleMacroExpand(
  value: string,
  selStart: number,
  selEnd: number,
): TextEditResult | null {
  if (selStart !== selEnd) return null;
  const queryMatch = findLatexCommandQuery(value, selStart);
  if (!queryMatch || !queryMatch.query) return null;

  const cmd = `\\${queryMatch.query}`;
  const expanded = AUTO_EXPAND_MACROS[cmd];
  if (!expanded) return null;

  // Do not double-expand if braces already immediately follow the cursor
  const after = value.slice(selEnd);
  if (after.startsWith('{') || after.startsWith('_{')) {
    return null;
  }

  return applyPredictorAccept(value, queryMatch.start, queryMatch.end, expanded);
}

/**
 * Finds the next empty `{}` placeholder position (caret placed inside `{|}`), searching
 * forward from `caret` and wrapping around from the beginning if needed.
 */
export function findNextPlaceholderCaret(
  value: string,
  caret: number,
): number | null {
  const safeCaret = Math.max(0, Math.min(caret, value.length));
  // If cursor is currently inside `{}`, search starting past the current `}`
  const searchFrom =
    safeCaret > 0 && value[safeCaret - 1] === '{' && value[safeCaret] === '}'
      ? safeCaret + 1
      : safeCaret;

  const forward = value.indexOf('{}', searchFrom);
  if (forward !== -1) {
    return forward + 1;
  }

  const wrapped = value.indexOf('{}', 0);
  if (wrapped !== -1 && wrapped + 1 !== safeCaret) {
    return wrapped + 1;
  }

  return null;
}
