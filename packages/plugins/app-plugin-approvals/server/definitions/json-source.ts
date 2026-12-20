/**
 * Parses a JSON file and remembers where each value starts, so a problem can name the line of a JSON Pointer.
 * `JSON.parse` keeps no positions and a dependency for this is not worth it: JSON's grammar is small.
 */

export interface SourcePosition {
  /** 1-based. */
  readonly line: number;
  /** 1-based. */
  readonly column: number;
}

export type ParsedJson =
  | {
      readonly ok: true;
      readonly value: unknown;
      /** Where the value at a pointer starts; for a missing one, the nearest ancestor that exists. */
      readonly locate: (pointer: string) => SourcePosition;
      /** Where the key of an object member is, for problems about the key itself. */
      readonly locateKey: (pointer: string) => SourcePosition;
    }
  | {
      readonly ok: false;
      readonly message: string;
      readonly position: SourcePosition;
    };

class JsonSyntaxError extends Error {
  public readonly offset: number;

  public constructor(message: string, offset: number) {
    super(message);
    this.offset = offset;
  }
}

/** Escapes one segment of a JSON Pointer. */
export function pointerSegment(segment: string | number): string {
  return String(segment).replaceAll('~', '~0').replaceAll('/', '~1');
}

export function parseJsonSource(text: string): ParsedJson {
  const lineStarts = [0];
  for (let i = 0; i < text.length; i += 1)
    if (text[i] === '\n') lineStarts.push(i + 1);
  const position = (offset: number): SourcePosition => {
    let low = 0;
    let high = lineStarts.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (lineStarts[middle] <= offset) low = middle;
      else high = middle - 1;
    }
    return { line: low + 1, column: offset - lineStarts[low] + 1 };
  };

  const values = new Map<string, number>();
  const keys = new Map<string, number>();
  let i = 0;
  const fail = (message: string): never => {
    throw new JsonSyntaxError(message, i);
  };
  const space = (): void => {
    while (i < text.length && ' \t\r\n'.includes(text[i])) i += 1;
  };
  const string = (): string => {
    const start = i;
    i += 1;
    let out = '';
    for (;;) {
      if (i >= text.length) {
        i = start;
        fail('Unterminated string');
      }
      const char = text[i];
      if (char === '"') {
        i += 1;
        return out;
      }
      if (char < ' ') fail('Control character in string');
      if (char === '\\') {
        const escape = text[i + 1];
        const simple: Record<string, string> = {
          '"': '"',
          '\\': '\\',
          '/': '/',
          b: '\b',
          f: '\f',
          n: '\n',
          r: '\r',
          t: '\t',
        };
        if (escape !== undefined && escape in simple) {
          out += simple[escape];
          i += 2;
        } else if (
          escape === 'u' &&
          /^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))
        ) {
          out += String.fromCharCode(parseInt(text.slice(i + 2, i + 6), 16));
          i += 6;
        } else fail('Invalid escape in string');
        continue;
      }
      out += char;
      i += 1;
    }
  };
  const value = (pointer: string): unknown => {
    space();
    values.set(pointer, i);
    const char = text[i];
    if (char === '{') {
      i += 1;
      const out: Record<string, unknown> = {};
      space();
      if (text[i] === '}') {
        i += 1;
        return out;
      }
      for (;;) {
        space();
        if (text[i] !== '"') fail('Expected a property name in double quotes');
        const keyAt = i;
        const key = string();
        const child = `${pointer}/${pointerSegment(key)}`;
        keys.set(child, keyAt);
        space();
        if (text[i] !== ':') fail('Expected ":" after a property name');
        i += 1;
        out[key] = value(child);
        space();
        if (text[i] === ',') {
          i += 1;
          continue;
        }
        if (text[i] === '}') {
          i += 1;
          return out;
        }
        fail('Expected "," or "}"');
      }
    }
    if (char === '[') {
      i += 1;
      const out: unknown[] = [];
      space();
      if (text[i] === ']') {
        i += 1;
        return out;
      }
      for (;;) {
        out.push(value(`${pointer}/${out.length}`));
        space();
        if (text[i] === ',') {
          i += 1;
          continue;
        }
        if (text[i] === ']') {
          i += 1;
          return out;
        }
        fail('Expected "," or "]"');
      }
    }
    if (char === '"') return string();
    const literal =
      /^(?:true|false|null|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?)/.exec(
        text.slice(i),
      );
    if (!literal)
      fail(i >= text.length ? 'Unexpected end of file' : 'Unexpected token');
    i += literal![0].length;
    return JSON.parse(literal![0]) as unknown;
  };

  try {
    // A byte order mark is not JSON but editors write one.
    if (text.charCodeAt(0) === 0xfeff) i = 1;
    const parsed = value('');
    space();
    if (i < text.length) fail('Unexpected content after the JSON value');
    const nearest = (
      first: Map<string, number>,
      pointer: string,
    ): SourcePosition => {
      const exact = first.get(pointer);
      if (exact !== undefined) return position(exact);
      let current = pointer;
      while (current !== '') {
        current = current.slice(0, current.lastIndexOf('/'));
        const at = values.get(current);
        if (at !== undefined) return position(at);
      }
      return position(values.get('') ?? 0);
    };
    return {
      ok: true,
      value: parsed,
      locate: (pointer) => nearest(values, pointer),
      locateKey: (pointer) => nearest(keys, pointer),
    };
  } catch (error) {
    if (!(error instanceof JsonSyntaxError)) throw error;
    return {
      ok: false,
      message: error.message,
      position: position(error.offset),
    };
  }
}
