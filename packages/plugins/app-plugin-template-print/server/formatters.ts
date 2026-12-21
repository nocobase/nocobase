export type Formatter = (value: unknown, ...args: string[]) => string | number;

const digits = '零壹贰叁肆伍陆柒捌玖';
const places = ['', '拾', '佰', '仟'];
const groups = ['', '万', '亿', '兆'];

function upperInteger(integer: string): string {
  let result = '';
  let pendingZero = false;
  for (let index = 0; index < integer.length; index++) {
    const power = integer.length - index - 1;
    const digit = Number(integer[index]);
    if (digit) {
      if (pendingZero) result += digits[0];
      result += digits[digit] + places[power % 4];
      pendingZero = false;
    } else if (result) pendingZero = true;
    if (
      power % 4 === 0 &&
      Number(integer.slice(Math.max(0, index - 3), index + 1))
    ) {
      result += groups[power / 4];
    }
  }
  return result || digits[0];
}

function amount(value: unknown): number {
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error('Expected a monetary amount');
  return number;
}

const decimal = new Intl.NumberFormat('en-US', {
  useGrouping: false,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function rmbUpper(value: unknown): string {
  const number = amount(value);
  const [integer, fraction] = decimal.format(Math.abs(number)).split('.');
  if (integer.length > 16)
    throw new RangeError('RMB amount exceeds 16 integer digits');
  const jiao = Number(fraction[0]);
  const fen = Number(fraction[1]);
  let result = upperInteger(integer) + '元';
  if (jiao) result += digits[jiao] + '角';
  if (fen)
    result += (!jiao && integer !== '0' ? '零' : '') + digits[fen] + '分';
  else result += '整';
  return number < 0 && result !== '零元整' ? '负' + result : result;
}

export const builtins: Record<string, Formatter> = {
  currency(value, currency = 'CNY', locale = 'zh-CN') {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    }).format(amount(value));
  },
  rmbUpper,
  date(value, pattern = 'YYYY-MM-DD') {
    const date = new Date(typeof value === 'number' ? value : String(value));
    const iso = date.toISOString();
    const parts: Record<string, string> = {
      YYYY: iso.slice(0, 4),
      MM: iso.slice(5, 7),
      DD: iso.slice(8, 10),
      HH: iso.slice(11, 13),
      mm: iso.slice(14, 16),
      ss: iso.slice(17, 19),
    };
    return pattern.replace(/YYYY|MM|DD|HH|mm|ss/g, (token) => parts[token]);
  },
};
