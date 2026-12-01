import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HISTORY_LIMIT,
  addEquationToHistory,
  buildMatrixLatex,
  deleteHistoryEquation,
  filterHistoryEquations,
  formatCopyOutput,
  formatInsertToCleanLatex,
  formatInsertToDisplayLatex,
  toggleFavoriteEquation,
  tokenizeLatex,
} from './latexTransform';
import {
  LATEX_PREDICTOR_ITEMS,
  RIBBON_GROUPS,
} from '../data/symbolLibrary';

test('formatInsertToDisplayLatex and formatInsertToCleanLatex replace placeholders accurately', () => {
  assert.equal(
    formatInsertToDisplayLatex('\\frac{#@}{#?}'),
    '\\frac{\\square}{\\square}',
  );
  assert.equal(formatInsertToCleanLatex('\\frac{#@}{#?}'), '\\frac{}{}');
  assert.equal(
    formatInsertToCleanLatex('\\sqrt[#?]{#@}'),
    '\\sqrt[]{}',
  );
});

test('buildMatrixLatex builds bounded N x M matrices for supported environments', () => {
  const mat = buildMatrixLatex(2, 3, 'bmatrix', true);
  assert.match(mat, /^\\begin\{bmatrix\}/);
  assert.match(mat, /\\end\{bmatrix\}$/);
  assert.equal((mat.match(/#\?/g) ?? []).length, 6);

  const clamped = buildMatrixLatex(10, 0, 'vmatrix', false);
  assert.match(clamped, /^\\begin\{vmatrix\}/);
  assert.match(clamped, /a_\{61\}/);
});

test('formatCopyOutput formats raw, inline, and block LaTeX', () => {
  assert.equal(formatCopyOutput('  a^2 + b^2 = c^2  ', 'raw'), 'a^2 + b^2 = c^2');
  assert.equal(formatCopyOutput('x + y', 'inline'), '$x + y$');
  assert.equal(formatCopyOutput('x + y', 'block'), '$$\nx + y\n$$');
  assert.equal(formatCopyOutput('   ', 'inline'), '');
});

test('tokenizeLatex classifies commands, braces, operators, numbers, and comments', () => {
  const tokens = tokenizeLatex('\\frac{1}{2} + \\dot{x} % ode');
  assert.equal(tokens[0].type, 'command');
  assert.equal(tokens[0].value, '\\frac');
  assert.ok(tokens.some((t) => t.type === 'brace' && t.value === '{'));
  assert.ok(tokens.some((t) => t.type === 'number' && t.value === '1'));
  assert.ok(tokens.some((t) => t.type === 'operator' && t.value === '+'));
  assert.ok(tokens.some((t) => t.type === 'comment' && t.value === '% ode'));
});

test('history store enforces 50-item cap while preserving favorites and deduplication', () => {
  let list = addEquationToHistory([], 'x = 1', 1000, 'First');
  list = toggleFavoriteEquation(list, list[0].id);

  for (let i = 2; i <= 60; i++) {
    list = addEquationToHistory(list, `x = ${i}`, 1000 + i);
  }

  assert.equal(list.length, HISTORY_LIMIT);
  assert.ok(
    list.some((item) => item.latex === 'x = 1' && item.favorite === true),
    'Favorited item must remain preserved when history exceeds 50',
  );

  // Deduplication updates timestamp without creating duplicates
  const beforeLen = list.length;
  list = addEquationToHistory(list, 'x = 60', 9999);
  assert.equal(list.length, beforeLen);
  assert.equal(list[0].latex, 'x = 60');

  const favOnly = filterHistoryEquations(list, '', true);
  assert.equal(favOnly.length, 1);

  const deleted = deleteHistoryEquation(list, favOnly[0].id);
  assert.equal(deleted.length, HISTORY_LIMIT - 1);
});

test('unified 2-row ribbon groups and predictor catalog contain unique ids across both rows', () => {
  const row1 = RIBBON_GROUPS.filter((g) => g.row === 1);
  const row2 = RIBBON_GROUPS.filter((g) => g.row === 2);
  assert.equal(row1.length, 7);
  assert.equal(row2.length, 8);

  const groupIds = new Set<string>();
  const symbolIds = new Set<string>();
  for (const group of RIBBON_GROUPS) {
    assert.ok(!groupIds.has(group.id), `Duplicate group id: ${group.id}`);
    groupIds.add(group.id);
    assert.ok(group.primary.length > 0);
    for (const item of [...group.primary, ...group.extended]) {
      assert.ok(!symbolIds.has(item.id), `Duplicate symbol id: ${item.id}`);
      symbolIds.add(item.id);
    }
  }

  assert.ok(LATEX_PREDICTOR_ITEMS.length >= 60);
});
