import { AsyncLocalStorage } from 'node:async_hooks';
import type Carbone from 'carbone';
import { strFromU8, strToU8, zipSync } from 'fflate';
import { builtins, type Formatter } from './formatters.js';
import { openDocument, isTextPart } from './inspect.js';

export interface RenderOptions {
  template: Buffer;
  data: object;
  formatters?: Record<string, Formatter>;
}

// Carbone registers formatters process-wide. Only register dispatchers, never a plugin's closures.
const current = new AsyncLocalStorage<Map<string, Formatter>>();

function register(carbone: typeof Carbone, name: string): void {
  if (!/^[a-zA-Z_]\w*$/.test(name)) throw new Error('Invalid formatter name');
  carbone.addFormatters({
    [name](value: unknown, ...args: string[]) {
      const formatter = current.getStore()?.get(name);
      if (!formatter) throw new Error(`Missing formatter: ${name}`);
      return formatter(value, ...args);
    },
  });
}

function renderPart(
  carbone: typeof Carbone,
  xml: string,
  data: object,
): Promise<string> {
  return new Promise((resolve, reject) => {
    carbone.renderXML(
      xml,
      data,
      { extension: 'docx', timezone: 'UTC' },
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
}: RenderOptions): Promise<Buffer> {
  const files = openDocument(template);
  const { default: carbone } = await import('carbone');
  const active = new Map(Object.entries({ ...builtins, ...formatters }));
  for (const name of active.keys()) register(carbone, name);
  return current.run(active, async () => {
    for (const [name, bytes] of Object.entries(files)) {
      if (isTextPart(name))
        files[name] = strToU8(
          await renderPart(carbone, strFromU8(bytes), data),
        );
    }
    return Buffer.from(zipSync(files));
  });
}
