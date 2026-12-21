import { readFileSync } from 'node:fs';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { expect, it } from 'vitest';
import plugin, { inspect, render } from '../../server/index.js';

const invoice = readFileSync(
  new URL('../fixtures/invoice.docx', import.meta.url),
);

function withMarker(marker: string): Buffer {
  const files = unzipSync(invoice);
  files['word/document.xml'] = strToU8(
    strFromU8(files['word/document.xml']).replace('{d.number}', marker),
  );
  return Buffer.from(zipSync(files));
}

function xml(doc: Buffer): string {
  return strFromU8(unzipSync(doc)['word/document.xml']);
}

it('inspects split markers, rows and syntax errors by paragraph without registering routes', () => {
  expect(plugin.routes).toEqual([]);
  const result = inspect(
    withMarker('{d.or</w:t></w:r><w:r><w:t>der.id:label()}'),
  );
  expect(result.errors).toEqual([]);
  expect(result.variables).toContain('d.order.id');
  expect(result.variables).toContain('d.lines[i].description');
  expect(result.loops).toEqual(['d.lines']);
  expect(
    inspect(withMarker('{d.bad[} {d.x:date(} {d.open')).errors,
  ).toMatchObject([
    { part: 'word/document.xml', paragraph: 2, marker: '{d.bad[}' },
    { marker: '{d.x:date(}' },
    { marker: '{d.open' },
  ]);
});

it('renders invoice rows, amounts, dates and request-local formatters', async () => {
  const template = withMarker(
    "{d.number:label()} {d.amount:currency('USD','en-US')} {d.amount:rmbUpper()} {d.when:date()}",
  );
  const data = {
    number: 42,
    amount: 10001.05,
    when: '2026-01-02',
    customerName: 'A & B',
    lines: [
      { description: 'First' },
      { description: 'Second' },
      { description: 'Third' },
    ],
  };
  const results = await Promise.all(
    ['red', 'blue'].map((prefix) =>
      render({
        template,
        data,
        formatters: { label: (value) => prefix + String(value) },
      }),
    ),
  );
  for (const [index, doc] of results.entries()) {
    expect(Buffer.isBuffer(doc)).toBe(true);
    const output = xml(doc);
    expect(output).toContain(index ? 'blue42' : 'red42');
    expect(output).toContain('$10,001.05');
    expect(output).toContain('壹万零壹元零伍分');
    expect(output).toContain('2026-01-02');
    expect(output).toContain('A &amp; B');
    expect(output).toMatch(/First.*Second.*Third/s);
    expect(output).not.toContain('{d.');
  }
  await expect(render({ template, data })).rejects.toThrow('Missing formatter');
});

it.each([
  [0, '零元整'],
  [100000001, '壹亿零壹元整'],
  [-10.12, '负壹拾元壹角贰分'],
])('formats %s in uppercase RMB', async (amount, expected) => {
  expect(
    xml(
      await render({
        template: withMarker('{d.amount:rmbUpper()}'),
        data: { amount },
      }),
    ),
  ).toContain(expected);
});
