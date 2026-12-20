import { Ajv2020, type ValidateFunction } from 'ajv/dist/2020.js';

import { z } from 'zod';

import type {
  ApprovalModel,
  ModelField,
} from '../../shared/definition/model.js';
import type { DocumentField } from '../../shared/definition/field-model.js';

const ajv = new Ajv2020({
  allErrors: true,
  strict: false,
  multipleOfPrecision: 10,
  addUsedSchema: false,
});
export function decimalText(value: string | number, scale?: number): string {
  let text = String(value);
  // Number clients can use exponent notation. Expand it without rounding again.
  const exponent = /^(-?)(\d+)(?:\.(\d+))?e([+-]?\d+)$/i.exec(text);
  if (exponent) {
    const [, sign, whole, fraction = '', power] = exponent;
    const digits = whole + fraction;
    const point = whole.length + Number(power);
    const left = point > 0 ? digits.slice(0, point).padEnd(point, '0') : '0';
    const right = point < 0 ? '0'.repeat(-point) + digits : digits.slice(point);
    text = sign + left + (right ? '.' + right : '');
  }
  const [whole, fraction = ''] = text.split('.');
  const fixed = scale === undefined ? fraction : fraction.padEnd(scale, '0');
  return whole.replace(/^(-?)0+(?=\d)/, '$1') + (fixed ? '.' + fixed : '');
}

function decimalUnits(value: number, scale: number, roundUp: boolean): bigint {
  const [whole, fraction = ''] = decimalText(Math.abs(value)).split('.');
  const units = BigInt(whole + fraction.slice(0, scale).padEnd(scale, '0'));
  const truncated = /[1-9]/.test(fraction.slice(scale));
  if (value < 0) return -units - (truncated && !roundUp ? 1n : 0n);
  return units + (truncated && roundUp ? 1n : 0n);
}

export function decimalBoundConflict(
  field: DocumentField,
  minimum: number | undefined,
  maximum: number | undefined,
): 'minimum' | 'maximum' | undefined {
  const { precision, scale } = field;
  if (scale === undefined) {
    if (precision === undefined) return undefined;
    const limit = 10 ** precision;
    if (minimum !== undefined && minimum >= limit) return 'minimum';
    if (maximum !== undefined && maximum <= -limit) return 'maximum';
    return undefined;
  }

  // Round bounds inward in integer units, so an interval between two representable values is detected exactly.
  const lower =
    minimum === undefined ? undefined : decimalUnits(minimum, scale, true);
  const upper =
    maximum === undefined ? undefined : decimalUnits(maximum, scale, false);
  if (precision !== undefined) {
    const limit = 10n ** BigInt(precision) - 1n;
    if (lower !== undefined && lower > limit) return 'minimum';
    if (upper !== undefined && upper < -limit) return 'maximum';
  }
  return lower !== undefined && upper !== undefined && lower > upper
    ? 'maximum'
    : undefined;
}

export function compareDecimals(left: string, right: string): number {
  const parts = (value: string) => {
    const [whole, fraction = ''] = value.replace(/^-/, '').split('.');
    return {
      negative: value.startsWith('-') && /[1-9]/.test(value),
      whole: whole.replace(/^0+/, ''),
      fraction: fraction.replace(/0+$/, ''),
    };
  };
  const a = parts(left);
  const b = parts(right);
  if (a.negative !== b.negative) return a.negative ? -1 : 1;
  const alphabetical = (x: string, y: string) => (x === y ? 0 : x < y ? -1 : 1);
  // With trailing zeros removed, lexical fractional order is numeric order.
  const magnitude =
    a.whole.length - b.whole.length ||
    alphabetical(a.whole, b.whole) ||
    alphabetical(a.fraction, b.fraction);
  return a.negative ? -magnitude : magnitude;
}

ajv.addKeyword({
  keyword: 'approvalDecimal',
  type: 'string',
  schemaType: 'object',
  validate: (
    spec: NonNullable<ModelField['approvalDecimal']>,
    value: string,
  ) => {
    const match = /^-?(\d+)(?:\.(\d+))?$/.exec(value);
    if (!match) return false;
    const whole = match[1].replace(/^0+/, '').length;
    const fraction = (match[2] ?? '').length;
    return (
      (spec.scale === undefined || fraction <= spec.scale) &&
      (spec.precision === undefined ||
        whole <= spec.precision - (spec.scale ?? 0)) &&
      (spec.minimum === undefined ||
        compareDecimals(value, decimalText(spec.minimum)) >= 0) &&
      (spec.maximum === undefined ||
        compareDecimals(value, decimalText(spec.maximum)) <= 0)
    );
  },
});
ajv.addFormat('date', (value: string) => z.iso.date().safeParse(value).success);
ajv.addFormat(
  'date-time',
  (value: string) => z.iso.datetime({ offset: true }).safeParse(value).success,
);
ajv.addFormat(
  'local-date-time',
  (value: string) =>
    !/(?:Z|[+-]\d\d:\d\d)$/.test(value) &&
    z.iso.datetime({ local: true }).safeParse(value).success,
);
ajv.addFormat('time', (value: string) => z.iso.time().safeParse(value).success);
ajv.addFormat('uuid', (value: string) => z.guid().safeParse(value).success);
ajv.addFormat('email', (value: string) => z.email().safeParse(value).success);
ajv.addFormat('url', (value: string) => z.httpUrl().safeParse(value).success);
ajv.addFormat('phone', /^[+]?\d[\d ().-]{4,30}$/);

export function valueValidator(field: ModelField): ValidateFunction {
  return ajv.compile(field);
}

const cache = new WeakMap<
  ApprovalModel,
  { full: ValidateFunction; partial: ValidateFunction }
>();

export function modelValidators(model: ApprovalModel): {
  full: ValidateFunction;
  partial: ValidateFunction;
} {
  let result = cache.get(model);
  if (!result) {
    const { required: _required, ...partial } = model;
    result = {
      full: ajv.compile({ additionalProperties: false, ...model }),
      partial: ajv.compile({ additionalProperties: false, ...partial }),
    };
    cache.set(model, result);
  }
  return result;
}
