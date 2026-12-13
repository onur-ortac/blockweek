/// <reference types="node" />
// I18N-02: no UI text as string literals in components. Scans src/components
// (and App.tsx) with the TypeScript parser and reports JSX text, text-bearing
// attributes and toast messages that contain words.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOTS = ['src/components', 'src/App.tsx'];
const TEXT_ATTRS = new Set([
  'aria-label',
  'aria-description',
  'aria-roledescription',
  'aria-valuetext',
  'title',
  'placeholder',
  'alt',
  'label',
  'hint',
  'tooltip',
  'description',
]);
const TOAST_CALLS = new Set([
  'toast',
  'undoToast',
  'success',
  'error',
  'info',
  'warning',
  'message',
]);
/** Not translated: the product name, other names and key caps. */
const ALLOWED = new Set([
  'Blockweek',
  'GitHub',
  'MIT',
  'English',
  'Türkçe',
  'Esc',
  'Enter',
  'Shift',
  'Alt',
  'Ctrl',
  'Tab',
  'Space',
  'Delete',
  'Backspace',
]);

function files(path: string): string[] {
  if (statSync(path).isFile())
    return /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path) ? [path] : [];
  return readdirSync(path).flatMap((name) => files(join(path, name)));
}

function hasWords(text: string): boolean {
  const words = text.match(/[A-Za-zÀ-ž]{2,}/g) ?? [];
  return words.some((w) => !ALLOWED.has(w));
}

function offenders(file: string): string[] {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const found: string[] = [];
  const report = (node: ts.Node, text: string) => {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart());
    found.push(`${file}:${line + 1} ${JSON.stringify(text.trim())}`);
  };
  const literalText = (node: ts.Node | undefined): string | null => {
    if (!node) return null;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if (ts.isTemplateExpression(node))
      return node.head.text + node.templateSpans.map((s) => s.literal.text).join(' ');
    if (ts.isJsxExpression(node)) return literalText(node.expression);
    if (ts.isConditionalExpression(node))
      return (
        [literalText(node.whenTrue), literalText(node.whenFalse)].filter(Boolean).join(' ') || null
      );
    return null;
  };
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && hasWords(node.text)) report(node, node.text);
    if (ts.isJsxAttribute(node) && TEXT_ATTRS.has(node.name.getText())) {
      const text = literalText(node.initializer);
      if (text && hasWords(text)) report(node, text);
    }
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const name = ts.isIdentifier(callee)
        ? callee.text
        : ts.isPropertyAccessExpression(callee)
          ? callee.name.text
          : '';
      const text = literalText(node.arguments[0]);
      if (TOAST_CALLS.has(name) && text && hasWords(text)) report(node, text);
    }
    if (
      ts.isPropertyAssignment(node) &&
      ['label', 'title', 'hint', 'description'].includes(node.name.getText())
    ) {
      const text = literalText(node.initializer);
      if (text && hasWords(text)) report(node, text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe('I18N-02', () => {
  it('components contain no UI string literals', () => {
    expect(ROOTS.flatMap(files).flatMap(offenders)).toEqual([]);
  });
});
