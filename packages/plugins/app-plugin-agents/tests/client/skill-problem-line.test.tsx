import { describe, expect, it } from 'vitest';

import { problemLine } from '../../client/pages/skills/workbench/problem-line.js';

describe('front matter problem lines', () => {
  const content = '---\nname: export-orders\ndescription: \n---\n\n# Body\n';
  it('points at the field’s own line', () => {
    expect(problemLine(content, 'name')).toBe(2);
    expect(problemLine(content, 'description')).toBe(3);
  });
  it('points a missing field at the line closing the front matter', () => {
    expect(problemLine(content, 'license')).toBe(4);
  });
  it('points at the first line when there is no front matter', () => {
    expect(problemLine('# Body', 'name')).toBe(1);
  });
});
