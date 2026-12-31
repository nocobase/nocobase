import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { updateConfig, updatePolicy, type UpdatePolicy } from './schedule.js';
import { parse, stringify } from 'yaml';
import { z } from 'zod';
import {
  nodeIdentitySchema,
  nodeReportSchema,
  type NodeIdentity,
} from '@nocobase/app-daemon-protocol';

const dnsName =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/iu;

const httpHostname =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/iu;

const mainUrl = z.url({ protocol: /^https?$/ }).refine((value) => {
  const url = URL.parse(value);
  return (
    !!url &&
    url.port !== '0' &&
    !url.username &&
    !url.password &&
    !url.href.includes('?') &&
    !url.href.includes('#')
  );
});
const nodeName = z.string().trim().min(1).max(200);
const host = z.strictObject({
  listen: z.string().min(1).max(253),
  port: z.number().int().min(1).max(65535).optional(),
  directory: z.string().min(1),
});
const address = z.string().nullable().optional();

const configSchema = z.strictObject({
  schemaVersion: z.literal(1),
  update: updateConfig.optional(),
  server: z
    .strictObject({
      url: mainUrl,
      apiPrefix: z
        .string()
        .max(512)
        .regex(/^(?:\/[a-zA-Z0-9_~-][a-zA-Z0-9_.~-]*)+$/u)
        .optional(),
      tls: z
        .strictObject({ allowUntrusted: z.boolean().optional() })
        .optional(),
    })
    .refine(({ url }) => {
      const parsed = URL.parse(url);
      if (!parsed) return false;
      const { hostname, protocol } = parsed;
      return (
        (protocol === 'http:' ? httpHostname : dnsName).test(hostname) ||
        isIP(hostname.replace(/^\[|\]$/gu, '')) !== 0
      );
    }),
  node: z.strictObject({
    name: nodeName,
    appHost: host.extend({ type: z.literal('in-process') }),
    addresses: z
      .strictObject({ internal: address, public: address })
      .optional(),
  }),
});

// Read the original v1 layout without rewriting the user's file or credentials.
const legacyConfigSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    update: updateConfig.optional(),
    main: z.strictObject({ url: mainUrl }),
    node: z.strictObject({
      name: nodeName,
      type: z.literal('in-process'),
      host,
      access: z
        .strictObject({ internalAddress: address, publicAddress: address })
        .optional(),
    }),
  })
  .transform(({ main, node, update }) => ({
    update,
    schemaVersion: 1 as const,
    server: { url: main.url },
    node: {
      name: node.name,
      appHost: { type: node.type, ...node.host },
      addresses: {
        internal: node.access?.internalAddress,
        public: node.access?.publicAddress,
      },
    },
  }));

export interface Settings {
  update?: UpdatePolicy;
  home: string;
  main: URL;
  apiPrefix?: string;
  allowUntrusted: boolean;
  directory: string;
  artifactRoot: string;
  report: import('@nocobase/app-daemon-protocol').NodeReport;
}

export function apiPath(settings: Settings, route: string): string {
  return route.replace(
    /^\/api\/deployment(?=\/)/u,
    settings.apiPrefix ?? '/api/deployment',
  );
}

export function daemonHome(): string {
  return path.resolve(
    process.env.NOCOBASE_DAEMON_HOME ??
      path.join(os.homedir(), '.nocobase-daemon'),
  );
}

function defaultConfig(): z.output<typeof configSchema> {
  return {
    schemaVersion: 1,
    server: {
      url: 'https://main.example.com/main',
      tls: { allowUntrusted: false },
    },
    node: {
      name: os.hostname(),
      appHost: {
        type: 'in-process',
        listen: '127.0.0.1',
        directory: 'hosts/default',
      },
      addresses: { internal: null, public: null },
    },
  };
}

export async function initialize(home: string): Promise<void> {
  await mkdir(home, { recursive: true, mode: 0o700 });
  try {
    await writeFile(path.join(home, 'config.yml'), stringify(defaultConfig()), {
      flag: 'wx',
      mode: 0o600,
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
}

function parseConfig(config: unknown): z.output<typeof configSchema> {
  const legacy = legacyConfigSchema.safeParse(config);
  const result = configSchema.safeParse(legacy.success ? legacy.data : config);
  if (!result.success) {
    const field = result.error.issues.find(
      (issue) => issue.path[0] === 'update',
    );
    if (field)
      throw new Error('Invalid ' + field.path.join('.') + ' in config.yml.');
    throw new Error('Invalid Daemon config.yml.');
  }
  return result.data;
}

async function readConfig(
  home: string,
): Promise<z.output<typeof configSchema>> {
  return parseConfig(
    parse(await readFile(path.join(home, 'config.yml'), 'utf8')),
  );
}

function normalizedMain(value: string): URL {
  const url = new URL(value);
  url.pathname = url.pathname.replace(/\/?$/, '/');
  return url;
}

interface InstallConfig {
  server: string;
  apiPrefix?: string;
  allowUntrusted: boolean;
  name?: string;
  listen?: string;
  port?: string;
  internal?: string;
  public?: string;
}

/** Keep the existing data directory and unmentioned settings when enrolling with Main again. */
export async function prepareInstallation(
  home: string,
  options: InstallConfig,
): Promise<{ settings: Settings; save(): Promise<void> }> {
  const current = await readConfig(home).catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  });
  const config = current ?? defaultConfig();
  const node = config.node;
  const result = parseConfig({
    schemaVersion: 1,
    update: config.update,
    server: {
      url: options.server,
      apiPrefix: options.apiPrefix ?? config.server.apiPrefix,
      tls: { allowUntrusted: options.allowUntrusted },
    },
    node: {
      name: options.name ?? node.name,
      appHost: {
        ...node.appHost,
        listen: options.listen ?? node.appHost.listen,
        port:
          options.port === undefined
            ? node.appHost.port
            : options.port === 'auto'
              ? undefined
              : /^\d+$/u.test(options.port)
                ? Number(options.port)
                : NaN,
      },
      addresses: {
        internal:
          options.internal === undefined
            ? node.addresses?.internal
            : options.internal.trim() || null,
        public:
          options.public === undefined
            ? node.addresses?.public
            : options.public.trim() || null,
      },
    },
  });
  const settings = toSettings(home, result);
  if (current && normalizedMain(current.server.url).href !== settings.main.href)
    throw new Error(
      'This Daemon home belongs to a different Main. Set NOCOBASE_DAEMON_HOME to install another Daemon.',
    );
  return {
    settings,
    save: () =>
      writePrivateFile(path.join(home, 'config.yml'), stringify(result)),
  };
}

export async function loadSettings(home: string): Promise<Settings> {
  return toSettings(home, await readConfig(home));
}

function toSettings(
  home: string,
  { server, node, update }: z.output<typeof configSchema>,
): Settings {
  const url = normalizedMain(server.url);
  return {
    home,
    main: url,
    apiPrefix: server.apiPrefix,
    update: updatePolicy(update),
    allowUntrusted:
      url.protocol === 'https:' && server.tls?.allowUntrusted === true,
    directory: path.resolve(home, node.appHost.directory),
    artifactRoot: path.join(home, 'cache', 'artifacts'),
    report: nodeReportSchema.parse({
      name: node.name,
      host: node.appHost.listen,
      port: node.appHost.port ?? null,
      internalAddress: node.addresses?.internal ?? null,
      publicAddress: node.addresses?.public ?? null,
    }),
  };
}

export async function writePrivateJson(
  file: string,
  value: unknown,
): Promise<void> {
  await writePrivateFile(file, JSON.stringify(value));
}

async function writePrivateFile(file: string, content: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, content, {
      flag: 'wx',
      mode: 0o600,
    });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function loadIdentity(settings: Settings): Promise<NodeIdentity> {
  const stored = z
    .object({ main: z.string(), identity: nodeIdentitySchema })
    .safeParse(
      JSON.parse(
        await readFile(
          path.join(settings.home, 'identity', 'credentials.json'),
          'utf8',
        ),
      ),
    );
  if (!stored.success || stored.data.main !== settings.main.href)
    throw new Error('Daemon credentials do not match the configured Main URL.');
  return stored.data.identity;
}

export async function saveIdentity(
  settings: Settings,
  identity: NodeIdentity,
): Promise<void> {
  await writePrivateJson(
    path.join(settings.home, 'identity', 'credentials.json'),
    {
      main: settings.main.href,
      identity,
    },
  );
}
