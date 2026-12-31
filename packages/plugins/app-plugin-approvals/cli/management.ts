import { CommandError } from '@nocobase/app-cli';
import { Args, Flags, type Interfaces } from '@oclif/core';
import type { Application } from '@nocobase/app-server';
import {
  ApprovalAppCommand,
  invalid,
  versionArgs,
  type Arg,
  type Option,
} from './inspect.ts';
import { APPROVAL_KEY_PATTERN, USER_COLLECTION } from '../shared/names.js';

type Container = Application['container'];
type Result = Record<string, unknown>;
const prefix = 'pnpm nocobase approvals';
function validateKey(key: string) {
  if (!APPROVAL_KEY_PATTERN.test(key)) throw invalid('Invalid approval key.');
}

export class List extends ApprovalAppCommand {
  static override summary = 'List local approvals.';
  static override description =
    'Search approval names and keys, optionally within a category.';
  static override examples: string[] = [
    'pnpm nocobase approvals list --q leave',
  ];
  static override flags: { category: Option; q: Option } = {
    category: Flags.string({ description: 'Filter by category.' }),
    q: Flags.string({ description: 'Search key or name.' }),
  };
  public async run(): Promise<Result> {
    const { flags } = await this.parse(List);
    const { approvalManagementToken } = await import('../server/tokens.js');
    return this.withApprovals(async (container, locale) => {
      const approvals = await container
        .resolve(approvalManagementToken)
        .list(locale, {
          ...(flags.category !== undefined ? { category: flags.category } : {}),
          ...(flags.q !== undefined ? { q: flags.q } : {}),
        });
      for (const a of approvals)
        this.log(
          [
            a.key,
            a.name,
            a.category,
            'V' + a.currentVersion.no,
            a.enabled ? 'enabled' : 'disabled',
          ].join('\t'),
        );
      if (!approvals.length) this.log('No approvals found.');
      return { approvals };
    });
  }
}

export class Versions extends ApprovalAppCommand {
  static override summary = 'List versions of a local approval.';
  static override description =
    'Show versions newest first, with the current selection and settings revision.';
  static override examples: string[] = [
    'pnpm nocobase approvals versions list leave --page-size 10',
  ];
  static override args: { key: Arg } = { key: versionArgs.key };
  static override flags: {
    page: Interfaces.OptionFlag<number>;
    'page-size': Interfaces.OptionFlag<number>;
  } = {
    page: Flags.integer({ min: 1, default: 1, description: 'Page number.' }),
    'page-size': Flags.integer({
      min: 1,
      max: 100,
      default: 20,
      description: 'Versions per page.',
    }),
  };
  public async run(): Promise<Result> {
    const {
      args: { key },
      flags,
    } = await this.parse(Versions);
    validateKey(key);
    const { approvalManagementToken } = await import('../server/tokens.js');
    return this.withApprovals(async (container) => {
      const management = container.resolve(approvalManagementToken);
      const { data: versions, meta } = await management.versions(
        key,
        flags.page,
        flags['page-size'],
      );
      const { enabled, revision: settingsRevision } =
        await management.settings(key);
      this.log(
        key +
          ' ' +
          (enabled ? 'enabled' : 'disabled') +
          ', settings revision ' +
          settingsRevision +
          ', ' +
          meta.total +
          ' versions',
      );
      for (const v of versions)
        this.log(
          'V' +
            v.no +
            '  revision ' +
            v.revision +
            '  ' +
            v.state +
            (v.current ? '  current' : ''),
        );
      return { key, enabled, settingsRevision, versions, meta };
    });
  }
}

const writeFlags: {
  actor: Option;
  'dry-run': Interfaces.BooleanFlag<boolean>;
} = {
  actor: Flags.string({
    description: 'Existing user ID to record, otherwise no user.',
  }),
  'dry-run': Flags.boolean({ description: 'Show the plan without writing.' }),
};
const settingsFlags: typeof writeFlags & {
  force: Interfaces.BooleanFlag<boolean>;
  revision: Interfaces.OptionFlag<number | undefined>;
} = {
  ...writeFlags,
  force: Flags.boolean({ description: 'Apply without prompting.' }),
  revision: Flags.integer({
    min: 0,
    description:
      'Expected version revision for activation or settings revision for a toggle.',
  }),
};

async function context(container: Container, id: string | undefined) {
  const { databaseManagerToken } = await import('@nocobase/db');
  const { approvalExtensionsToken, approvalManagementToken } =
    await import('../server/tokens.js');
  const db = container.resolve(databaseManagerToken).connection();
  if (
    id !== undefined &&
    (!id || !(await db.repository(USER_COLLECTION).findOne({ filter: { id } })))
  )
    throw invalid('Provide an existing user ID for --actor.');
  return {
    db,
    actor: {
      id: id ?? '',
      canCode: true,
      canActivate: true,
      source: 'cli' as const,
    },
    extensions: container.has(approvalExtensionsToken)
      ? container.resolve(approvalExtensionsToken)
      : undefined,
    management: container.resolve(approvalManagementToken),
  };
}

function summary(plan: Result, indent = ''): string {
  return Object.entries(plan)
    .map(([name, value]) => {
      const label =
        indent + name.replace(/[A-Z]/g, (letter) => ' ' + letter.toLowerCase());
      if (Array.isArray(value))
        return (
          label +
          '  ' +
          (value.length
            ? value
                .map((item) =>
                  typeof item === 'object'
                    ? '\n' + summary(item, indent + '  ')
                    : String(item),
                )
                .join(', ')
            : 'none')
        );
      if (value && typeof value === 'object')
        return label + '\n' + summary(value as Result, indent + '  ');
      return label + '  ' + String(value);
    })
    .join('\n');
}

abstract class Write extends ApprovalAppCommand {
  protected noop(plan: Result): Result {
    this.setStatus('success-noop');
    this.log(summary(plan));
    return { plan };
  }
  protected async confirm(
    plan: Result,
    flags: { force: boolean; 'dry-run': boolean },
    args: string[],
  ): Promise<boolean> {
    if (flags['dry-run']) {
      this.noop(plan);
      return false;
    }
    if (flags.force) {
      this.log(summary(plan));
      return true;
    }
    if (process.env['CI'] || !process.stdin.isTTY || !process.stdout.isTTY)
      throw new CommandError('Review the plan and pass --force to apply it.', {
        code: 'FORCE_REQUIRED',
        exit: 2,
        details: { plan },
        suggestions: ['--dry-run', '--force'].map((flag) => ({
          message:
            flag === '--force'
              ? 'Apply after confirmation.'
              : 'Review without writing.',
          run: {
            command: 'pnpm',
            args: ['nocobase', 'approvals', ...args, flag],
          },
        })),
      });
    const { createInterface } = await import('node:readline/promises');
    const output = this.jsonEnabled() ? process.stderr : process.stdout;
    output.write(summary(plan) + '\n');
    const reader = createInterface({ input: process.stdin, output });
    try {
      if (
        !/^y(es)?$/i.test(
          (await reader.question('Apply this plan? [y/N] ')).trim(),
        )
      )
        throw new CommandError('Cancelled.', { code: 'CANCELLED' });
      return true;
    } finally {
      reader.close();
    }
  }
}

export class Import extends Write {
  static override summary = 'Import approval directories as candidates.';
  static override description =
    'Read one approval or the configured directory. Review and enable each version separately.';
  static override examples: string[] = [
    'pnpm nocobase approvals import',
    'pnpm nocobase approvals import ./approvals/leave --dry-run',
  ];
  static override args: {
    dir: Interfaces.Arg<string | undefined, Interfaces.CustomOptions>;
  } = {
    dir: Args.string({
      description: 'Directory relative to the working directory.',
    }),
  };
  static override flags: typeof writeFlags = writeFlags;
  public async run(): Promise<Result> {
    const { args, flags } = await this.parse(Import);
    const path = await import('node:path');
    const { approvalDefinitionsServiceToken, approvalsConfigToken } =
      await import('../server/tokens.js');
    const { findApprovalDirectories, readApprovalPackage } =
      await import('../server/definitions/directory.js');
    return this.withApprovals(async (container, locale) => {
      const { extensions } = await context(container, flags.actor);
      const definitions = container.resolve(approvalDefinitionsServiceToken);
      const directories = await findApprovalDirectories(
        args.dir === undefined
          ? container.resolve(approvalsConfigToken).dir
          : path.resolve(args.dir),
      );
      const plan = { directories, actor: flags.actor ?? null };
      if (!directories.length) return { ...this.noop(plan), approvals: [] };
      if (flags['dry-run']) return this.noop(plan);
      const approvals = [];
      for (const directory of directories) {
        const pkg = await readApprovalPackage(directory);
        await extensions?.beforeImportDirectory?.(
          directory,
          flags.actor ?? null,
        );
        const warnings =
          (await extensions?.inspectImportWarnings?.(directory, pkg.key)) ?? [];
        const result = await definitions.importPackage(pkg, {
          source: 'import',
          ...(flags.actor ? { authorId: flags.actor } : {}),
          locale,
          origin: { cli: 'import' },
        });
        const next =
          result.status === 'invalid'
            ? prefix + ' check ' + directory
            : result.versionNo === undefined
              ? prefix + ' versions list ' + pkg.key
              : prefix +
                ' enable ' +
                pkg.key +
                ' ' +
                result.versionNo +
                ' --dry-run';
        approvals.push({ directory, ...result, warnings, next });
        this.log(
          pkg.key +
            ' ' +
            result.status +
            '\n' +
            summary({
              unknownUsers: result.unknownUsers,
              missingEnv: result.missingEnv,
              warnings,
              next,
            }),
        );
      }
      const failed = approvals.filter((a) => a.status === 'invalid');
      if (failed.length)
        throw new CommandError(
          'Invalid approvals: ' + failed.map((a) => a.key).join(', '),
          {
            code: 'APPROVALS_CHECK_FAILED',
            details: { approvals },
            suggestions: failed.map((a) => a.next),
          },
        );
      if (approvals.every((a) => a.status === 'skipped'))
        this.setStatus('success-noop');
      return { approvals };
    }, 'import');
  }
}

abstract class Toggle extends Write {
  protected async toggle(
    key: string,
    enable: boolean,
    flags: {
      actor?: string | undefined;
      force: boolean;
      'dry-run': boolean;
      revision?: number | undefined;
    },
    target?: number | 'latest',
  ): Promise<Result> {
    validateKey(key);
    const command = enable ? 'enable' : 'disable';
    return this.withApprovals(async (container, locale) => {
      const { db, actor, extensions, management } = await context(
        container,
        flags.actor,
      );
      const flow = await management.overview(key, locale);
      const current = flow.currentVersion;
      const numbers = [current, ...flow.otherVersions]
        .map((v) => v.no)
        .sort((a, b) => b - a);
      const latest = numbers[0]!;
      const base = {
        key,
        previousVersion: current.no,
        actor: flags.actor ?? null,
        enabledBefore: flow.enabled,
        enabledAfter: enable,
      };
      const args = [command, ...this.argv];
      if (enable && (target !== undefined || current.state !== 'ready')) {
        if (target === undefined && numbers.length > 1)
          throw new CommandError('Choose a version: ' + numbers.join(', '), {
            code: 'INVALID_USAGE',
            exit: 2,
            details: { versions: numbers },
            suggestions: [
              prefix + ' enable ' + key + ' ' + latest + ' --dry-run',
              prefix + ' enable ' + key + ' --latest',
            ],
          });
        const no = typeof target === 'number' ? target : latest;
        if (current.no === no && current.state === 'ready' && flow.enabled)
          return this.noop(base);
        const { revision, missing, dataAccess, latestTest } =
          await management.versionDetail(key, no);
        if (flags.revision !== undefined && flags.revision !== revision)
          throw new CommandError('The selected version changed.', {
            code: 'DRAFT_CHANGED',
            details: { key, revision },
            suggestions: [prefix + ' versions list ' + key],
          });
        const plan = {
          ...base,
          targetVersion: no,
          revision,
          problems: await management.check(key, no),
          missing,
          dataAccess,
          latestTest,
        };
        if (!(await this.confirm(plan, flags, args))) return { plan };
        const version = await management.activate(
          actor,
          key,
          no,
          flags.revision ?? revision,
          true,
        );
        return { plan, version };
      }
      const plan = {
        ...base,
        settingsRevision: flow.settingsRevision,
        ...(enable
          ? {}
          : {
              inFlight: flow.inFlight,
              ...(extensions?.referencesOf
                ? { referencedBy: await extensions.referencesOf(db, key) }
                : {}),
            }),
      };
      if (flow.enabled === enable) {
        const next =
          enable && latest > current.no
            ? prefix + ' enable ' + key + ' ' + latest
            : undefined;
        if (next) this.log('To switch versions: ' + next + ' (or --latest)');
        return { ...this.noop(plan), next };
      }
      if (
        flags.revision !== undefined &&
        flags.revision !== flow.settingsRevision
      )
        throw new CommandError('Approval settings changed.', {
          code: 'SETTINGS_CHANGED',
          details: { key, revision: flow.settingsRevision },
          suggestions: [prefix + ' versions list ' + key],
        });
      if (!(await this.confirm(plan, flags, args))) return { plan };
      const settings = await management.patchSettings(actor, key, {
        revision: flags.revision ?? flow.settingsRevision,
        enabled: enable,
        currentVersionId: current.id,
      });
      return { plan, settings };
    }, command);
  }
}

export class Enable extends Toggle {
  static override summary = 'Enable a local approval.';
  static override description =
    'Review and activate a selected version or the only initial version. Otherwise reopen the current version without switching.';
  static override examples: string[] = [
    'pnpm nocobase approvals enable leave --dry-run',
    'pnpm nocobase approvals enable leave 2 --force',
  ];
  static override args: {
    key: Arg;
    versionNo: Interfaces.Arg<string | undefined, Interfaces.CustomOptions>;
  } = {
    key: versionArgs.key,
    versionNo: Args.string({ description: 'Version number to activate.' }),
  };
  static override flags: typeof settingsFlags & {
    latest: Interfaces.BooleanFlag<boolean>;
  } = {
    ...settingsFlags,
    latest: Flags.boolean({
      description: 'Activate the highest version number.',
    }),
  };
  public async run(): Promise<Result> {
    const {
      args: { key, versionNo },
      flags,
    } = await this.parse(Enable);
    if (
      versionNo !== undefined &&
      (flags.latest ||
        !/^\d+$/.test(versionNo) ||
        Number(versionNo) < 1 ||
        !Number.isSafeInteger(Number(versionNo)))
    )
      throw invalid('Use a positive version number or --latest, never both.');
    return this.toggle(
      key,
      true,
      flags,
      flags.latest
        ? 'latest'
        : versionNo === undefined
          ? undefined
          : Number(versionNo),
    );
  }
}
export class Disable extends Toggle {
  static override summary = 'Disable a local approval.';
  static override description =
    'Review running requests and references before closing new submissions. Preserve the selected version.';
  static override examples: string[] = [
    'pnpm nocobase approvals disable leave --dry-run',
  ];
  static override args: { key: Arg } = { key: versionArgs.key };
  static override flags: typeof settingsFlags = settingsFlags;
  public async run(): Promise<Result> {
    const { args, flags } = await this.parse(Disable);
    return this.toggle(args.key, false, flags);
  }
}
