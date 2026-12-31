import path from 'node:path';

import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
  type AppConfigRuleInput,
  type ConfigValidator,
} from '@nocobase/app-server/config';
import { validateAuditRedactRules, type AuditRedactRules } from './redact.js';

export type AuditFileOptions = {
  readonly path: string;
  readonly maxFileSizeMB?: number;
  readonly retentionDays?: number;
};

export interface AuditDestinationConfig {
  readonly driver: string;
  readonly options?: Readonly<Record<string, unknown>>;
}

export interface AuditConfig {
  /** Global default in days. File destinations resolve it at startup. */
  readonly retentionDays?: number;
  readonly enabled?: boolean;
  readonly autoDetect?: boolean;
  /** Opt in to bounded JSON snapshots. A route can opt out, and false disables them for every route. */
  readonly captureBody?: boolean;
  /** Applied in addition to built-in credential masking and route rules. */
  readonly redact?: AuditRedactRules;
  readonly transports?: Readonly<Record<string, AuditDestinationConfig>>;
}

export const auditDefaults: Required<
  Pick<AuditConfig, 'enabled' | 'autoDetect' | 'retentionDays'>
> = {
  retentionDays: 180,
  enabled: true,
  autoDetect: false,
};

const validName = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/u;

export function isAuditName(value: unknown): value is string {
  return typeof value === 'string' && validName.test(value);
}

function validateAuditFileOptions(
  options: Readonly<Record<string, unknown>>,
  error: (key: string, message: string) => void,
): void {
  const value = options.path;
  if (
    typeof value !== 'string' ||
    value.includes('\0') ||
    /[/\\]$/.test(value) ||
    !/^[a-zA-Z0-9_-]+\.jsonl$/.test(path.basename(value))
  )
    error(
      'path',
      'must name a .jsonl file with letters, numbers, underscores or hyphens.',
    );
  for (const key of Object.keys(options)) {
    if (key !== 'path' && key !== 'maxFileSizeMB' && key !== 'retentionDays')
      error(key, 'is not a file audit option.');
  }
  for (const key of ['maxFileSizeMB', 'retentionDays'] as const) {
    const value = options[key];
    if (
      value !== undefined &&
      (typeof value !== 'number' || !Number.isFinite(value) || value <= 0)
    )
      error(key, 'must be a positive finite number.');
  }
}

function isMapping(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function validateAuditConfig(
  value: unknown,
  error: (path: string, message: string) => void,
): void {
  if (!isMapping(value)) {
    error('', 'must be a mapping.');
    return;
  }
  for (const key of Object.keys(value)) {
    if (
      ![
        'retentionDays',
        'enabled',
        'autoDetect',
        'captureBody',
        'redact',
        'transports',
      ].includes(key)
    )
      error(key, 'is not an audit setting.');
  }
  for (const key of ['enabled', 'autoDetect', 'captureBody']) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean')
      error(key, 'must be a boolean.');
  }
  const days = value.retentionDays;
  if (
    days !== undefined &&
    (typeof days !== 'number' ||
      !Number.isInteger(days) ||
      days < 7 ||
      days > 3650)
  )
    error('retentionDays', 'must be an integer between 7 and 3650.');
  if (value.redact !== undefined)
    validateAuditRedactRules(value.redact, (path, message) =>
      error(path ? `redact.${path}` : 'redact', message),
    );
  if (value.transports === undefined) return;
  if (!isMapping(value.transports)) {
    error('transports', 'must be a mapping.');
    return;
  }
  for (const [name, destination] of Object.entries(value.transports)) {
    if (!isAuditName(name)) {
      error('transports', 'contains an invalid destination name.');
      continue;
    }
    const path = `transports.${name}`;
    if (!isMapping(destination) || !isAuditName(destination.driver)) {
      error(path, 'requires a valid driver name.');
      continue;
    }
    if (
      Object.keys(destination).some(
        (key) => key !== 'driver' && key !== 'options',
      )
    )
      error(path, 'accepts only driver and options.');
    if (destination.options !== undefined && !isMapping(destination.options)) {
      error(`${path}.options`, 'must be a mapping.');
      continue;
    }
    if (value.enabled !== false && destination.driver === 'file')
      validateAuditFileOptions(destination.options ?? {}, (key, message) =>
        error(`${path}.options.${key}`, message),
      );
  }
}

export interface AuditConfigFactory extends AppConfigFactory<AuditConfig> {
  (): AuditConfig;
  readonly rules: AppConfigRuleInput;
}

export function defineAuditConfig(
  defaults: AuditConfig = {},
  validate?: ConfigValidator<AuditConfig>,
): AuditConfigFactory {
  const values = {
    ...auditDefaults,
    ...defaults,
    retentionDays: defaults.retentionDays ?? auditDefaults.retentionDays,
  };
  const description =
    'Default audit log retention in days (7 to 3650). File destinations read this at startup.';
  const factory = defineAppConfig<AuditConfig>({
    defaults: values,
    writable: ['retentionDays'],
    apply: { '*': 'restart', retentionDays: 'live' },
    liveMode: 'read-on-use',
    fields: {
      retentionDays: {
        type: 'number',
        default: values.retentionDays,
        description,
      },
      enabled: {
        type: 'boolean',
        default: values.enabled,
        description: 'Collect events when audit destinations are configured.',
      },
      autoDetect: {
        type: 'boolean',
        default: values.autoDetect,
        description: 'Automatically audit documented mutations.',
      },
      captureBody: {
        type: 'boolean',
        description: 'Allow bounded request and response body snapshots.',
      },
      redact: {
        type: 'object',
        description: 'Additional masking rules for audit events.',
      },
      transports: {
        type: 'object',
        description: 'Named audit destinations and their driver options.',
      },
    },
    env: {
      AUDIT_RETENTION_DAYS: envInteger('retentionDays', {
        required: false,
        description,
      }),
    },
    validate: validate ? [validateSection, validate] : validateSection,
  });
  // Static defaults also support the original runtime-free call.
  return Object.assign(() => values, { rules: factory.rules! });
}

const validateSection: ConfigValidator<AuditConfig> = (value, context) => {
  validateAuditConfig(value, (path, message) => context.error(path, message));
};
