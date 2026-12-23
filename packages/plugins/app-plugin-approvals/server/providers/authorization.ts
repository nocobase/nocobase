/**
 * Both approval resources belong to System settings and appear with the approval management page in the role editor.
 * Extension plugins (such as the commercial extension) contribute additional actions
 * to `approvalAccessRegistryToken` during `register()`, and this provider merges and calls
 * `authz.resources.define()` once per business during `boot()`.
 */
import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  ACCESS_NAMESPACE,
  ACTION_RISKS,
  BUSINESS_ACTIONS,
  BUSINESS_KEYS,
  DESCRIBED_KEYS,
  IMPLIED_KEYS,
  RESOURCE_TYPE,
  RETAINED_PRO_ACTIONS,
  SETTINGS_APPROVALS_PAGE_ID,
  accessText,
  actionText,
  businessText,
  type Business,
} from '../../shared/access.js';
import {
  ApprovalAccessRegistry,
  type ApprovalAccessActionSpec,
} from '../spi.js';
import { approvalAccessRegistryToken } from '../tokens.js';

function communityActionsFor(business: Business): ApprovalAccessActionSpec[] {
  return BUSINESS_KEYS.filter((entry) => entry.business === business).map(
    ({ key, action }) => ({
      action,
      title: actionText(key, 'title'),
      ...(DESCRIBED_KEYS.includes(key)
        ? { description: actionText(key, 'description') }
        : {}),
      ...(IMPLIED_KEYS[key]
        ? {
            requires: IMPLIED_KEYS[key].map((implied) =>
              implied.slice(implied.indexOf('/') + 1),
            ),
          }
        : {}),
      ...(ACTION_RISKS[key] ? { risk: ACTION_RISKS[key] } : {}),
    }),
  );
}

/**
 * The Approvals Pro actions it has not contributed, kept so roles granted them still load: they allow nothing here, the
 * role editor says so, and an agent never takes them by default.
 */
function retainedActions(
  business: Business,
  actions: NonNullable<(typeof RETAINED_PRO_ACTIONS)[Business]>,
): ApprovalAccessActionSpec[] {
  return actions.map(({ action, requires }) => ({
    action,
    title: actionText(`${business}/${action}`, 'title'),
    description: accessText('retainedAction'),
    requires,
  }));
}

/** The action the role editor turns on together with the approval management page. */
const PAGE_DEFAULT_KEY = 'approvalFlows.flows/view';

/**
 * The business whose actions the management page exists for: turning one on in the role editor opens the page with it.
 * Documents only offer to open it, since opening it also turns on viewing flows.
 */
const PAGE_BUSINESS: Business = 'approvalFlows.flows';

/** Group actions by page without coupling an action grant to browser access. */
export function registerBusinesses(
  authz: AppAuthorization,
  registry?: ApprovalAccessRegistry,
): void {
  const effective = registry ?? new ApprovalAccessRegistry();
  if (!registry) {
    for (const business of Object.keys(BUSINESS_ACTIONS) as Business[]) {
      effective.contribute(business, communityActionsFor(business));
    }
  }
  for (const business of Object.keys(BUSINESS_ACTIONS) as Business[]) {
    const actionsMap = new Map(effective.getActions(business));
    for (const spec of retainedActions(
      business,
      (RETAINED_PRO_ACTIONS[business] ?? []).filter(
        ({ action }) => !actionsMap.has(action),
      ),
    ))
      actionsMap.set(spec.action, spec);
    authz.resources.define({
      id: business,
      surface: 'settings',
      usedOn: [
        business === PAGE_BUSINESS
          ? { page: SETTINGS_APPROVALS_PAGE_ID, autoOpen: true }
          : SETTINGS_APPROVALS_PAGE_ID,
      ],
      title: businessText(business, 'title'),
      description: businessText(business, 'description'),
      legacyAliases: [{ type: RESOURCE_TYPE, id: business }],
      actions: Object.fromEntries(
        [...actionsMap.entries()].map(([action, spec]) => [
          action,
          {
            title: spec.title,
            ...(spec.description ? { description: spec.description } : {}),
            ...(spec.requires ? { requires: [...spec.requires] } : {}),
            ...(spec.humanOnly ? { humanOnly: spec.humanOnly } : {}),
            ...(spec.risk ? { risk: spec.risk } : {}),
            ...(`${business}/${action}` === PAGE_DEFAULT_KEY
              ? { defaultFor: [SETTINGS_APPROVALS_PAGE_ID] }
              : {}),
            ...(spec.agentDefault ||
            effective.agentDefaults.has(business + '/' + action)
              ? { agentDefault: true }
              : {}),
          },
        ]),
      ),
    });
  }
}

export class ApprovalFlowsAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${ACCESS_NAMESPACE}/authorization`;

  public override register(): void {
    const registry = this.app.container.has(approvalAccessRegistryToken)
      ? this.app.container.resolve(approvalAccessRegistryToken)
      : new ApprovalAccessRegistry();
    for (const business of Object.keys(BUSINESS_ACTIONS) as Business[]) {
      registry.contribute(business, communityActionsFor(business));
    }
    if (!this.app.container.has(approvalAccessRegistryToken)) {
      this.app.container.instance(approvalAccessRegistryToken, registry);
    }
  }

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (container.has(authorizationToken)) {
      const registry = container.has(approvalAccessRegistryToken)
        ? container.resolve(approvalAccessRegistryToken)
        : undefined;
      registerBusinesses(container.resolve(authorizationToken), registry);
    }
    return Promise.resolve();
  }
}
