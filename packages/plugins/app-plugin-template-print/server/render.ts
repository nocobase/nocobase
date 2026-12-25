import { AsyncLocalStorage } from 'node:async_hooks';
import { isPromise } from 'node:util/types';
import type Carbone from 'carbone';
import { strFromU8, strToU8, zipSync } from 'fflate';
import { createBuiltins, type Formatter } from './formatters.js';
import { openDocument, isTextPart } from './inspect.js';

export interface RenderOptions {
  template: Buffer;
  data: object;
  /** IANA time zone for timestamps. Defaults to UTC. */
  timezone?: string;
  formatters?: Record<string, Formatter>;
}

// Carbone registers formatters process-wide. Only register dispatchers, never a plugin's closures.
const current = new AsyncLocalStorage<Map<string, Formatter>>();

const dispatchers = new Map<string, Formatter>();

function register(carbone: typeof Carbone, names: Iterable<string>): void {
  // The public registry in Carbone 3.8.2 is missing from @types/carbone.
  const { formatters } = carbone as typeof Carbone & {
    readonly formatters: Readonly<Record<string, Formatter>>;
  };
  const additions = new Map<string, Formatter>();
  for (const name of names) {
    if (!/^[a-zA-Z_]\w*$/.test(name)) throw new Error('Invalid formatter name');
    if (Object.hasOwn(formatters, name)) {
      if (formatters[name] !== dispatchers.get(name)) {
        throw new Error(`Reserved formatter name: ${name}`);
      }
      continue;
    }
    additions.set(name, (value, ...args) => {
      const formatter = current.getStore()?.get(name);
      if (!formatter) throw new Error(`Missing formatter: ${name}`);
      const result: unknown = formatter(value, ...args);
      if (isPromise(result)) {
        // Report the contract violation even when the returned promise rejects.
        void result.catch(() => undefined);
        throw new Error(`Formatter must be synchronous: ${name}`);
      }
      if (typeof result !== 'string' && typeof result !== 'number') {
        throw new Error(`Expected text or a number from formatter: ${name}`);
      }
      return result;
    });
  }
  if (additions.size) {
    carbone.addFormatters(Object.fromEntries(additions));
    for (const [name, fn] of additions) dispatchers.set(name, fn);
  }
}

function renderPart(
  carbone: typeof Carbone,
  xml: string,
  data: object,
  timezone: string,
): Promise<string> {
  return new Promise((resolve, reject) => {
    carbone.renderXML(
      xml,
      data,
      { extension: 'docx', timezone },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      },
    );
  });
}

export async function render({
  template,
  data,
  formatters,
  timezone = 'UTC',
}: RenderOptions): Promise<Buffer> {
  const files = openDocument(template);
  const { default: carbone } = await import('carbone');
  const active = new Map(
    Object.entries({ ...createBuiltins(timezone), ...formatters }),
  );
  register(carbone, active.keys());
  return current.run(active, async () => {
    for (const [name, bytes] of Object.entries(files)) {
      if (isTextPart(name))
        files[name] = strToU8(
          await renderPart(carbone, strFromU8(bytes), data, timezone),
        );
    }
    return Buffer.from(zipSync(files));
  });
}
