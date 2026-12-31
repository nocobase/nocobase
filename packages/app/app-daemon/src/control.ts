import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import {
  daemonUpdateSchema,
  hostStartupErrorSchema,
  type DaemonUpdate,
  type HostStartupErrorCode,
} from '@nocobase/app-daemon-protocol';
const controlSchema = z.object({
  port: z.number().int().min(1).max(65535),
  token: z.string().regex(/^[\w-]{43}$/),
});

export function controlFile(home: string): string {
  return path.join(home, 'control.json');
}

export async function control(
  home: string,
  action: 'status' | 'stop' | 'prepare-update' | 'report-update',
): Promise<{
  running: boolean;
  update?: DaemonUpdate;
  refusal?: string;
  hostReady: boolean;
  port: number | null;
  hostErrorCode?: HostStartupErrorCode;
}> {
  let state: z.infer<typeof controlSchema>;
  try {
    state = controlSchema.parse(
      JSON.parse(await readFile(controlFile(home), 'utf8')),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return { running: false, hostReady: false, port: null };
  }
  let response: Response;
  try {
    response = await fetch(`http://127.0.0.1:${state.port}/${action}`, {
      method: action === 'status' ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${state.token}` },
      redirect: 'error',
      signal: AbortSignal.timeout(action === 'stop' ? 600_000 : 2000),
    });
  } catch (error) {
    const code = (error as { cause?: { code?: string } }).cause?.code;
    if (code !== 'ECONNREFUSED') throw error;
    return { running: false, hostReady: false, port: null };
  }
  if (!response.ok) throw new Error('Daemon control request failed.');
  return z
    .object({
      running: z.boolean(),
      update: daemonUpdateSchema.optional(),
      refusal: z.string().optional(),
      hostReady: z.boolean(),
      port: z.number().nullable(),
      hostErrorCode: hostStartupErrorSchema.optional(),
    })
    .parse(await response.json());
}
