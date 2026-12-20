import path from 'node:path';

import { AppConfig } from '@nocobase/app-server/config';
/** Share the registry during registration, then resolve configuration after all extensions have registered. */
import {
  selectAppDatabaseConnections,
  type AppDatabaseConfig,
} from '@nocobase/app-server/database';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { loggingToken } from '@nocobase/app-server/logging';
import { ServiceProvider } from '@nocobase/service-provider';

import { MAIN_CONNECTION } from '../../shared/definition/access.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import {
  checkApprovalsDirectory,
  checkUiPackages,
  resolveApprovalsConfig,
  type ApprovalsConfigInput,
  type ApprovalsConfigProblem,
} from '../settings/config.js';
import { ApprovalExtensionRegistry } from '../spi.js';
import { approvalsConfigToken, approvalExtensionsToken } from '../tokens.js';

export class ApprovalsConfigError extends Error {
  public readonly problems: readonly ApprovalsConfigProblem[];

  public constructor(problems: readonly ApprovalsConfigProblem[]) {
    super(
      `The approvals configuration cannot start: ${problems.map((problem) => problem.message).join(' ')}`,
    );
    this.name = 'ApprovalsConfigError';
    this.problems = problems;
  }
}

export class ApprovalFlowsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = PACKAGE_NAME;

  private configProblems: readonly ApprovalsConfigProblem[] = [];

  public override register(): void {
    if (!this.app.container.has(approvalExtensionsToken)) {
      this.app.container.instance(
        approvalExtensionsToken,
        new ApprovalExtensionRegistry(),
      );
    }
    this.app.container.singleton(approvalsConfigToken, (container) => {
      const registry = container.resolve(approvalExtensionsToken);
      const { config, problems } = resolveApprovalsConfig({
        input: this.app.config.get<ApprovalsConfigInput>('approvals'),
        env: process.env,
        nodeEnv: this.app.nodeEnv,
        rootDir: this.app.paths.rootDir,
        packagesDir: path.dirname(this.app.paths.serverDir),
        databaseDir: this.app.paths.databaseDir,
        extensions: registry.configExtensions,
      });
      const section =
        this.app.config instanceof AppConfig
          ? this.app.config.sectionRules().get('approvals')
          : undefined;
      if (section) {
        const missing = registry.configExtensions
          .flatMap((extension) => Object.keys(extension.fields))
          .filter((field) => !section.fields?.[field]);
        if (missing.length)
          throw new ApprovalsConfigError([
            {
              level: 'error',
              code: 'FEATURE_UNAVAILABLE',
              field: 'approvals',
              message:
                'Register the matching approvals configuration extensions with defineApprovalsConfig({ extensions }) for ' +
                missing.join(', ') +
                '.',
            },
          ]);
      }
      this.configProblems = problems;
      return config;
    });
  }

  public override async boot(): Promise<void> {
    const { container } = this.app;
    const registry = container.resolve(approvalExtensionsToken);
    const config = container.resolve(approvalsConfigToken);
    const problems: ApprovalsConfigProblem[] = [
      ...this.configProblems,
      ...(await checkApprovalsDirectory(config)),
      ...(registry.uiCode ? await checkUiPackages(config) : []),
    ];
    const database = this.app.config.get<AppDatabaseConfig>('database');
    if (
      database &&
      Object.hasOwn(database.connections, MAIN_CONNECTION) &&
      selectAppDatabaseConnections(database, {})?.[0] !== MAIN_CONNECTION
    )
      problems.push({
        level: 'error',
        code: 'INVALID_VALUE',
        field: 'database.connections.main',
        message:
          'The database connection name "main" is reserved for the default connection in approval hook access.',
      });
    const errors = problems.filter((problem) => problem.level === 'error');
    if (errors.length > 0) throw new ApprovalsConfigError(errors);
    const logger = container.has(loggingToken)
      ? container.resolve(loggingToken).getLogger('approval-flows')
      : undefined;
    for (const problem of problems) {
      const entry = { code: problem.code, field: problem.field };
      if (!logger)
        (problem.level === 'warning' ? console.warn : console.info)(
          problem.message,
        );
      else if (problem.level === 'warning') logger.warn(entry, problem.message);
      else logger.info(entry, problem.message);
    }
  }
}
