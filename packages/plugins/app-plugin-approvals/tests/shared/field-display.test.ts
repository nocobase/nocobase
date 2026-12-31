// How a field is named and shown (package.md, fields.json; ui.md 5.7): inferred from the collection, the column
// comment and the name, overridden by the locales and fields.json, and marked for review while guessed from the name.
import { describe, expect, it } from 'vitest';

import {
  fieldDisplay,
  inferWidget,
  widgetsFor,
} from '../../shared/field-display.js';

const none = () => undefined;

describe('field display', () => {
  it('infers a widget from the type, then from the name where the type says little', () => {
    expect(inferWidget({ name: 'amount', type: 'decimal' })).toEqual({
      widget: 'money',
      from: 'name',
    });
    expect(inferWidget({ name: 'amount', type: 'integer' }).widget).toBe(
      'number',
    );
    expect(inferWidget({ name: 'contact_phone', type: 'string' }).widget).toBe(
      'phone',
    );
    expect(
      inferWidget({ name: 'status', type: 'string', values: ['a'] }),
    ).toEqual({ widget: 'select', from: 'type' });
    expect(inferWidget({ name: 'done', type: 'boolean' }).widget).toBe(
      'toggle',
    );
    expect(widgetsFor({ name: 'amount', type: 'decimal' })).toEqual([
      'money',
      'number',
      'percent',
    ]);
  });

  it('ui.fields: resolves titles and help independently from locales and the schema', () => {
    const facts = {
      name: 'vendor_id',
      type: 'string',
      description: 'Supplier help',
    };
    expect(fieldDisplay(facts, undefined, none)).toMatchObject({
      title: 'vendor_id',
      titleFrom: 'name',
      help: 'Supplier help',
    });
    const titled = { ...facts, title: 'Supplier' };
    expect(fieldDisplay(titled, undefined, none)).toMatchObject({
      title: 'Supplier',
      titleFrom: 'schema',
      help: 'Supplier help',
    });
    const messages = {
      'field.vendor_id': 'Vendor',
      'help.vendor_id': 'Choose a vendor',
    };
    expect(
      fieldDisplay(
        titled,
        undefined,
        (key) => messages[key as keyof typeof messages],
      ),
    ).toMatchObject({
      title: 'Vendor',
      titleFrom: 'locale',
      help: 'Choose a vendor',
    });
  });

  it('takes the widget and its settings from the model and stops asking once confirmed', () => {
    const facts = {
      name: 'amount',
      type: 'decimal',
      title: 'Amount',
      scale: 2,
    };
    expect(fieldDisplay(facts, undefined, none)).toMatchObject({
      widget: 'money',
      currency: 'CNY',
      decimals: 2,
      review: true,
    });
    expect(
      fieldDisplay(facts, { widget: 'number', decimals: 0 }, none),
    ).toMatchObject({
      widget: 'number',
      widgetFrom: 'file',
      decimals: 0,
      review: false,
    });
    expect(
      fieldDisplay(facts, { confirmed: true, currency: 'USD' }, none),
    ).toMatchObject({ currency: 'USD', review: false });
    // A widget the type cannot use falls back to the inference.
    expect(fieldDisplay(facts, { widget: 'toggle' }, none).widget).toBe(
      'money',
    );
  });

  it('labels options from the locales', () => {
    const display = fieldDisplay(
      { name: 'level', type: 'string', values: ['high', 'low'] },
      undefined,
      (key) => (key === 'option.level.high' ? 'High' : undefined),
    );
    expect(display.labels).toEqual({ high: 'High' });
  });
});
