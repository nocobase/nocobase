# Rendering DOCX on the server

Rendering depends on **carbone** under the [Carbone Community License](https://github.com/carboneio/carbone/blob/master/LICENSE.md). Include this notice and link when distributing the application. Never expose a general rendering service to third parties.

Declare `@nocobase/app-plugin-template-print` as a peer dependency of the business plugin and a development dependency for local tests. The service owns the rendering engine. Supply a trusted DOCX Buffer from a server-controlled asset, limit archive expansion and row counts before accepting managed templates, and load only fields authorized for the caller.

```ts
import { inspect, render } from '@nocobase/app-plugin-template-print/server';

export async function printInvoice(
  template: Buffer,
  number: string,
  total: number,
): Promise<Buffer> {
  const { errors } = inspect(template);
  if (errors.length) {
    const { part, paragraph, message } = errors[0];
    throw new Error(`${part}, paragraph ${paragraph}: ${message}`);
  }
  return render({
    template,
    data: { number, total },
    formatters: { invoiceId: (value) => `INV-${String(value)}` },
  });
}
```

Use `{d.number:invoiceId()}` and `{d.total:rmbUpper()}`. Register synchronous, uniquely named business formatters through each call's `formatters` map. They receive the value and any literal arguments and return text or a number. Rendering rejects names already registered by the engine (such as `upperCase`) and callbacks that return promises. Use stable names defined in code. The three built-in formatters leave missing, null and empty string values blank. Numeric zero is a value.

- `{d.total:currency()}` formats amounts in major units as CNY by default. Use `{d.total:currency('USD','en-US')}` for US dollars.
- `{d.total:rmbUpper()}` rounds yuan to fen and spells out the amount, for example 10001.05 becomes 壹万零壹元零伍分.
- `{d.issued:date('YYYY/MM/DD')}` displays an ISO timestamp or Unix time in milliseconds. The default pattern is `YYYY-MM-DD`. Time tokens are `HH`, `mm` and `ss`.

Pass an IANA time zone per document, for example `await render({ template, data, timezone: 'Asia/Shanghai' })`. The default is `UTC`. With `{d.when:date('YYYY-MM-DD HH:mm:ss')}`, the instant `2026-01-01T23:00:00Z` prints as `2026-01-02 07:00:00` in Shanghai and `2026-01-01 23:00:00` by default. Include a UTC offset or Z in timestamp strings. Pass calendar-only dates through as plain fields to preserve the day across time zones.

Call `inspect(template)` when selecting a template. It reads body, header, footer and note paragraphs across Word runs. It returns distinct `variables` such as `d.lines[i].title` and `loops` such as `d.lines`, normalizing the next-row index to the current one. Each entry in `errors` contains the XML part, one-based paragraph, marker and diagnostic. Invalid archives throw. Syntax checks cover data paths, numeric indexes, i/j/k loops and formatter calls. Filtered loops such as `{d.lines[i, qty>1].description}` are outside this inspection grammar and report a syntax error even when the engine accepts them. Check actual formatter availability, values and table boundaries by rendering representative data. Other Office formats and conversion are separate application concerns.

## Data and tag examples

An invoice can use this object as `data`:

```json
{
  "number": "INV-001",
  "customer": { "name": "Acme" },
  "status": { "value": "paid", "label": "Paid" },
  "lines": [
    { "title": "Service A", "quantity": 2, "amount": 30 },
    { "title": "Service B", "quantity": 1, "amount": 20 }
  ]
}
```

Use `{d.number}`, `{d.customer.name}`, and `{d.status.label}` for scalar values. A repeating line table uses `{d.lines[i].title}` and corresponding quantity/amount tags in a pattern row, with a following row using `{d.lines[i+1].title}` to establish the repetition boundary. Root-array templates instead use `{d[i].number}` and `{d[i+1].number}`. Verify the row layout in the selected engine; a single `[i]` tag alone is not a complete repeatable-table example. The renderer supplies the `d` root: pass the object/array directly, not `{ d: data }` unless the template intentionally uses an extra level.

Custom image tags such as `{d.attachments[0].id:attachment()}` require a formatter and Office postprocessor defined by the owning App, as described in [office-processing.md](office-processing.md). They are not built-in image-loading APIs.
