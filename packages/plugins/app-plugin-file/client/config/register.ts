/**
 * The `drive` section of System settings › Application configuration, registered through `configFormRegistryToken`
 * when the application configuration plugin is installed: its category, titles, the disk drivers with their guidance
 * and row summaries, and a panel whose disk rows can become the default disk and run the storage check. The panel is
 * loaded only when the section is opened.
 */
import type { ServiceContainer } from '@nocobase/service-provider';
import {
  configFormRegistryToken,
  type ConfigFieldRegistration,
  type ConfigFormText,
  type ConfigNamedEntrySummaryInput,
} from '@nocobase/app-client/config';

import { FILE_NAMESPACE } from '../namespace.js';

export const DRIVE_DISKS_PATH = 'drive.disks';

const text = (key: string): ConfigFormText => ({
  ns: FILE_NAMESPACE,
  key: `configForms.${key}`,
});

const field = (key: string, description = false): ConfigFieldRegistration => ({
  title: text(`fields.${key}.title`),
  ...(description ? { description: text(`fields.${key}.description`) } : {}),
});

/** A value a summary may show: never a secret, which the list sends as `[redacted]`. */
function shown(value: unknown): string | undefined {
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' && value && value !== '[redacted]'
    ? value
    : undefined;
}

const join = (parts: readonly (string | undefined)[]): string | undefined =>
  parts.filter(Boolean).join(' · ') || undefined;

/** Product names and setting values only, so a summary reads the same in every language. */
export function summarizeDisk({
  variant,
  values,
}: ConfigNamedEntrySummaryInput): string | undefined {
  const visibility = shown(values.visibility);
  if (variant === 'fs') return join([shown(values.location), visibility]);
  const bucket = shown(values.bucket);
  const place = join([
    bucket ? `Bucket ${bucket}` : undefined,
    shown(values.region),
    visibility,
  ]);
  if (variant === 's3')
    return join([
      place,
      values['credentials.accessKeyId'] !== undefined
        ? 'Access key'
        : 'IAM role',
    ]);
  if (variant === 'oss')
    return join([
      place,
      values['credentials.provider'] === 'aliyun-ecs-ram-role'
        ? 'ECS RAM role'
        : values['credentials.accessKeyId'] !== undefined
          ? 'AccessKey'
          : undefined,
    ]);
  return place;
}

const COMMON: Readonly<Record<string, ConfigFieldRegistration>> = {
  visibility: field('visibility', true),
  maxFileSizeMb: field('maxFileSizeMb', true),
};

const BUCKET: Readonly<Record<string, ConfigFieldRegistration>> = {
  ...COMMON,
  bucket: field('bucket'),
  region: field('region', true),
  'credentials.accessKeyId': field('accessKeyId'),
};

const VARIANTS: Readonly<
  Record<string, Readonly<Record<string, ConfigFieldRegistration>>>
> = {
  fs: {
    ...COMMON,
    location: field('location', true),
    url: field('url', true),
  },
  s3: {
    ...BUCKET,
    endpoint: field('endpoint', true),
    cdnUrl: field('cdnUrl', true),
    forcePathStyle: field('forcePathStyle', true),
    'credentials.secretAccessKey': field('secretAccessKey', true),
  },
  oss: {
    ...BUCKET,
    region: field('ossRegion', true),
    domain: field('domain', true),
    internal: field('internal', true),
    'credentials.accessKeySecret': field('accessKeySecret', true),
    'credentials.provider': field('credentialsProvider', true),
    'credentials.roleName': field('roleName', true),
  },
};

/** Registers the section when the configuration page is installed; returns a function that removes it again. */
export function registerDriveConfigForms(
  container: ServiceContainer,
): () => void {
  if (!container.has(configFormRegistryToken)) return () => undefined;
  const registry = container.resolve(configFormRegistryToken);
  const removals = [
    registry.sections.register({
      section: 'drive',
      category: 'business',
      title: text('section.title'),
      description: text('section.description'),
      lazy: () => import('./drive-config-section.js'),
      fields: {
        default: field('default', true),
        disks: { title: text('section.disks') },
      },
    }),
    ...Object.entries(VARIANTS).map(([variant, fields]) =>
      registry.variants.register({
        path: DRIVE_DISKS_PATH,
        variant,
        title: text(`variants.${variant}.title`),
        description: text(`variants.${variant}.description`),
        hint: text(`variants.${variant}.hint`),
        summarize: summarizeDisk,
        fields,
      }),
    ),
  ];
  return () => removals.forEach((remove) => remove());
}
