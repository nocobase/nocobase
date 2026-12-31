// The model's texts come from the package's locale files, written flat (`"node.mgr"`) or nested (`{ "node": { "mgr" } }`):
// the checks accept both, so the model reads both.
import { describe, expect, it } from 'vitest';

import { compileVersion } from '../../server/compiler/compile.js';
import { modelText } from '../../server/engine/engine.js';
import { approvalPackage } from '../fixtures/approval-package.js';

describe('locale files of a compiled version', () => {
  it('reads nested and flat keys, a flat key winning over the same nested one', () => {
    const pkg = approvalPackage({
      'locales/zh-CN.json': {
        'approval.name': '采购',
        node: { mgr: '部门经理', ceo: '嵌套的总经理' },
        'node.ceo': '总经理',
      },
    });
    const model = compileVersion({
      id: '1',
      key: pkg.key,
      hash: 'h',
      envHash: 'e',
      files: Object.fromEntries(pkg.files),
      env: {},
    });
    expect(modelText(model, 'node.mgr', 'zh-CN')).toBe('部门经理');
    expect(modelText(model, 'node.ceo', 'zh-CN')).toBe('总经理');
    expect(modelText(model, 'category.purchase', 'en-US')).toBe('Purchasing');
    expect(modelText(model, 'approval.name', 'zh-CN')).toBe('采购');
  });

  // The canvas, the version comparison, the start page and the simulation name a node alike: in the reader's
  // language, else in English, else by its key, never in a third language.
  it.each([
    ['English comes after German', true, 'Finance'],
    ['there is no English', false, 'node.fin'],
  ])(
    'names a node in the reader’s language, then English, when %s',
    (_, english, name) => {
      const { 'locales/en-US.json': en, ...rest } = Object.fromEntries(
        approvalPackage().files,
      );
      const files: Record<string, string> = {
        'locales/de-DE.json': JSON.stringify({ 'node.fin': 'Finanzen' }),
        ...rest,
        ...(english
          ? { 'locales/en-US.json': en! }
          : { 'locales/zh-CN.json': en!.replace('"Finance"', '"财务"') }),
      };
      const model = compileVersion({
        id: '1',
        key: 'purchase',
        hash: 'h',
        envHash: 'e',
        files,
        env: {},
      });
      const reader = english ? 'zh-CN' : 'en-US';
      expect(modelText(model, 'node.fin', reader)).toBe(name);
    },
  );
});
