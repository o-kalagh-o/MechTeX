import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPredictorAccept,
  filterPredictorItems,
  findLatexCommandQuery,
  findNextPlaceholderCaret,
  handleMacroExpand,
  handleSmartBackspace,
  handleSmartBracketInput,
  insertSnippetAtCaret,
} from './latexEditorLogic';
import { LATEX_PREDICTOR_ITEMS } from '../data/symbolLibrary';

test('findLatexCommandQuery detects active backslash command and ignores escaped linebreaks', () => {
  assert.deepEqual(findLatexCommandQuery('\\fra', 4), {
    query: 'fra',
    start: 0,
    end: 4,
  });
  assert.deepEqual(findLatexCommandQuery('m\\ddot{x} + \\', 13), {
    query: '',
    start: 12,
    end: 13,
  });
  // Escaped \\ matrix row separator should not open predictor
  assert.equal(findLatexCommandQuery('a & b \\\\', 8), null);
  assert.equal(findLatexCommandQuery('x + y', 5), null);
  // Caret in middle of existing command doesn't trigger mid-word
  assert.equal(findLatexCommandQuery('\\alpha', 3), null);
});

test('filterPredictorItems ranks exact prefix matches first', () => {
  const fracMatches = filterPredictorItems(LATEX_PREDICTOR_ITEMS, 'fra', 10);
  assert.ok(fracMatches.length >= 4);
  assert.equal(fracMatches[0].snippet, '\\frac{}{}');

  const partialMatches = filterPredictorItems(LATEX_PREDICTOR_ITEMS, 'par', 10);
  assert.ok(partialMatches.some((item) => item.snippet === '\\partial'));
  assert.ok(
    partialMatches.some(
      (item) => item.snippet === '\\frac{\\partial}{\\partial x}',
    ),
  );

  const emptyMatches = filterPredictorItems(LATEX_PREDICTOR_ITEMS, '', 8);
  assert.equal(emptyMatches.length, 8);
});

test('applyPredictorAccept and insertSnippetAtCaret place caret inside first {}', () => {
  const accepted = applyPredictorAccept('y = \\fra', 4, 8, '\\frac{}{}');
  assert.equal(accepted.nextValue, 'y = \\frac{}{}');
  assert.equal(accepted.nextCaret, 'y = \\frac{'.length);

  const inserted = insertSnippetAtCaret('a + b', 2, 2, '\\sqrt{}');
  assert.equal(inserted.nextValue, 'a \\sqrt{}+ b');
  assert.equal(inserted.nextCaret, 'a \\sqrt{'.length);

  const alpha = applyPredictorAccept('\\al', 0, 3, '\\alpha');
  assert.equal(alpha.nextValue, '\\alpha');
  assert.equal(alpha.nextCaret, 6);
});

test('handleSmartBracketInput pairs brackets, steps over closing chars, and expands \\left(', () => {
  const paren = handleSmartBracketInput('x = ', 4, 4, '(');
  assert.deepEqual(paren, { nextValue: 'x = ()', nextCaret: 5 });

  const pipeOpen = handleSmartBracketInput('v = ', 4, 4, '|');
  assert.deepEqual(pipeOpen, { nextValue: 'v = ||', nextCaret: 5 });

  const pipeStep = handleSmartBracketInput('v = |x|', 6, 6, '|');
  assert.deepEqual(pipeStep, { nextValue: 'v = |x|', nextCaret: 7 });

  const closeStep = handleSmartBracketInput('(x)', 2, 2, ')');
  assert.deepEqual(closeStep, { nextValue: '(x)', nextCaret: 3 });

  const leftParen = handleSmartBracketInput('f\\left', 6, 6, '(');
  assert.deepEqual(leftParen, {
    nextValue: 'f\\left(  \\right)',
    nextCaret: 8,
  });
});

test('handleSmartBackspace removes empty bracket pairs', () => {
  assert.deepEqual(handleSmartBackspace('\\frac{}{}', 6, 6), {
    nextValue: '\\frac{}',
    nextCaret: 5,
  });
  assert.deepEqual(handleSmartBackspace('()', 1, 1), {
    nextValue: '',
    nextCaret: 0,
  });
  assert.equal(handleSmartBackspace('(a)', 2, 2), null);
});

test('handleMacroExpand expands \\frac, \\sqrt, \\int, \\sum, \\lim on trigger', () => {
  const frac = handleMacroExpand('y = \\frac', 9, 9);
  assert.deepEqual(frac, {
    nextValue: 'y = \\frac{}{}',
    nextCaret: 10,
  });

  const sqrt = handleMacroExpand('\\sqrt', 5, 5);
  assert.deepEqual(sqrt, {
    nextValue: '\\sqrt{}',
    nextCaret: 6,
  });

  const intExp = handleMacroExpand('\\int', 4, 4);
  assert.deepEqual(intExp, {
    nextValue: '\\int_{}^{}',
    nextCaret: 6,
  });

  // Does not double-expand if braces already present
  assert.equal(handleMacroExpand('\\frac{}{}', 5, 5), null);
});

test('findNextPlaceholderCaret jumps across {} placeholders and wraps around', () => {
  const formula = '\\frac{}{}+\\sqrt{}';
  assert.equal(findNextPlaceholderCaret(formula, 0), 6); // first {}
  assert.equal(findNextPlaceholderCaret(formula, 6), 8); // second {}
  assert.equal(findNextPlaceholderCaret(formula, 8), 16); // third {}
  assert.equal(findNextPlaceholderCaret(formula, 16), 6); // wrap to first {}
  assert.equal(findNextPlaceholderCaret('x^2 + y^2 = r^2', 4), null);
});
