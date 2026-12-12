import { randomUUID } from 'node:crypto';
import type {
  Application,
  ApplicationConfig,
} from '@nocobase/app-server/application';
import { i18nToken } from '@nocobase/app-server/i18n';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  apiExecutionResultOf,
  declaredRouteActionOf,
  declaredRouteOf,
  enableApiExecutionResult,
  getClientAddress,
  getRequestId,
  matchForwardedApiRoute,
  observeForwardedApiContext,
  repositoryEndpointOf,
} from '@nocobase/app-server/router';
import { ServiceProvider } from '@nocobase/service-provider';

import { auditDefaults, type AuditConfig } from './config.js';
import { createTrustedAuditProxies } from './ip.js';
import labels from './locales/en-US.js';
import locales from './locales/index.js';
import {
  auditSnapshot,
  copyAuditRedactRules,
  type AuditRedactRules,
} from './redact.js';
import { auditMiddleware } from './request.js';
import {
  AuditCoordinator,
  auditServiceToken,
  type AuditReportDetails,
} from './service.js';

const namespace = '@nocobase/audit';

/** Installs request auditing in an application assembled with app-server. */
export class AuditProvider<
  TConfig extends ApplicationConfig = ApplicationConfig,
> extends ServiceProvider<Application<TConfig>> {
  public readonly name: string = namespace;
  private readonly coordinator: AuditCoordinator;
  private configHooked = false;

  public constructor(app: Application<TConfig>) {
    super(app);
    this.coordinator = new AuditCoordinator((message, destination, details) =>
      this.report(message, destination, details),
    );
    // Providers can register drivers in either register() or boot(). Introduce
    // the service during composition so audit can shut down before those providers.
    app.container.instance(auditServiceToken, this.coordinator);
    const { config, paths } = app;
    app.addApiMiddleware({
      name: namespace,
      register: async (router) => {
        const audit = config.get<AuditConfig>('audit');
        // Without an active destination, configuration changes keep the default log.
        if (!(await this.coordinator.start(audit, paths))) return;
        this.recordConfigChanges(config, audit?.redact);
        const proxies = createTrustedAuditProxies(
          config.get('auth.advanced.ipAddress.trustedProxies'),
          (message) => {
            const logger = this.logger();
            if (logger) logger.warn(message);
            else console.warn(message);
          },
        );
        router.use(
          '*',
          auditMiddleware({
            host: {
              declaredRouteOf(context) {
                const spec = declaredRouteOf(context);
                return (
                  spec && { ...spec, repository: repositoryEndpointOf(spec) }
                );
              },
              declaredRouteActionOf,
              matchForwardedRoute: (context) =>
                matchForwardedApiRoute(context, app.forwardedApiRoutes.routers),
              observeForwardedContext: observeForwardedApiContext,
              enableExecutionResult: enableApiExecutionResult,
              executionResultOf: apiExecutionResultOf,
              getClientAddress,
              getRequestId,
            },
            service: this.coordinator,
            autoDetect: audit?.autoDetect ?? auditDefaults.autoDetect,
            captureBody: audit?.captureBody,
            redact: audit?.redact,
            proxies,
            ipAddressHeaders: config.get<readonly string[]>(
              'auth.advanced.ipAddress.ipAddressHeaders',
            ) ?? ['x-forwarded-for'],
            report: (message = 'Could not collect audit event.') =>
              this.report(message),
          }),
        );
      },
    });
  }

  public override register(): void {
    this.app.container
      .resolveIfCreated(i18nToken)
      ?.registerNamespace(namespace, locales);
  }

  public override async shutdown(): Promise<void> {
    if (this.configHooked) {
      this.configHooked = false;
      this.app.config.setRuntimeHooks?.({ audit: undefined });
    }
    await this.coordinator.close();
  }

  private recordConfigChanges(
    config: ApplicationConfig,
    redact: AuditRedactRules | undefined,
  ): void {
    if (!config.setRuntimeHooks) return;
    const rules = redact && copyAuditRedactRules(redact);
    this.configHooked = true;
    config.setRuntimeHooks({
      audit: ({ action, paths: keys, actor, metadata }) =>
        this.coordinator.record({
          requestId: randomUUID(),
          resource: 'config',
          action,
          operationName: labels.audit.operations.config[action],
          operationNameI18n: {
            ns: namespace,
            key: `audit.operations.config.${action}`,
          },
          targets: keys.map((key) => ({
            collection: 'configEntries',
            key: auditSnapshot(key, rules),
          })),
          ...(metadata ? { metadata: auditSnapshot(metadata, rules) } : {}),
          actor: actor
            ? { type: 'user', userId: actor }
            : { type: 'anonymous' },
          roles: [],
          outcome: 'success',
          status: 200,
          durationMs: 0,
          occurredAt: new Date().toISOString(),
        }),
    });
  }

  private logger() {
    return this.app.container
      .resolveIfCreated(loggingToken)
      ?.getLogger('audit');
  }

  private report(
    message: string,
    destination?: string,
    { level = 'error', ...details }: AuditReportDetails = {},
  ): void {
    const logger = this.logger();
    if (logger) logger[level]({ destination, ...details }, message);
    else
      console[level](
        [
          message,
          destination && `Destination: ${destination}.`,
          details.code && `Code: ${details.code}.`,
          details.dropped && `Dropped: ${details.dropped}.`,
          details.failed && `Failed: ${details.failed}.`,
        ]
          .filter(Boolean)
          .join(' '),
      );
  }
}
