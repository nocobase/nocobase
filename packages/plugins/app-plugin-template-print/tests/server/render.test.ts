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

it('rejects collisions without replacing engine formatters for later renders', async () => {
  const template = withMarker('{d.number:upperCase()}');
  const data = { number: 'invoice' };
  expect(xml(await render({ template, data }))).toContain('Invoice: INVOICE');
  await expect(
    render({ template, data, formatters: { upperCase: () => 'custom' } }),
  ).rejects.toThrow(/reserved.*upperCase/i);
  expect(xml(await render({ template, data }))).toContain('Invoice: INVOICE');
});

it.each([null, undefined, ''])(
  'leaves empty values (%s) blank across all built-ins',
  async (value) => {
    const template = withMarker(
      'A{d.value:currency()}B{d.value:rmbUpper()}C{d.value:date()}D',
    );
    expect(xml(await render({ template, data: { value } }))).toContain('ABCD');
  },
);

it('uses each render’s timezone at midnight boundaries and defaults to UTC', async () => {
  const template = withMarker("{d.when:date('YYYY-MM-DD HH:mm:ss')}");
  const data = { when: '2026-01-01T23:00:00Z' };
  const [local, utc] = await Promise.all([
    render({ template, data, timezone: 'Asia/Shanghai' }),
    render({ template, data }),
  ]);
  expect(xml(local)).toContain('2026-01-02 07:00:00');
  expect(xml(utc)).toContain('2026-01-01 23:00:00');
});

it('rejects asynchronous formatter results from JavaScript callers', async () => {
  const template = withMarker('{d.number:asyncLabel()}');
  await expect(
    render({
      template,
      data: { number: 1 },
      // @ts-expect-error JavaScript callers can supply an async function.
      formatters: { asyncLabel: async () => 'async' },
    }),
  ).rejects.toThrow(/synchronous/);
});
