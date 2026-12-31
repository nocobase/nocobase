import type { CredentialRoutePolicy } from '@nocobase/app-plugin-authentication';
import { declaredRouteActionsOf } from '@nocobase/app-server/router';
import type { AppAuthorization } from '@nocobase/app-plugin-authorization';
import type {
  AuthorizationTitle,
  ResourceActionRisk,
  ResourceRef,
} from '@nocobase/authorization/core';

import type { AgentActionOption } from '../../shared/agents.js';
import type { I18nText } from '../../shared/i18n.js';
import type { AgentActionCatalog } from '../core/agents/actions.js';
import {
  ONLINE_AGENT_CREDENTIAL,
  type OnlineAgentCredentialData,
} from '../cli/online-credential.js';
import {
  RUN_CREDENTIAL,
  type RunCredentialData,
} from '../cli/run-credential.js';
import {
  AGENTS_VIEW_ACTION,
  RUN_SELF_ACTION,
  isReadingAction,
  type ActionGate,
  type CallerGate,
  type CallerIdentity,
} from '../core/callers/index.js';

/** A title as agents show it; a plain string is its own key, which the client shows when nothing translates it. */
function i18n(title: AuthorizationTitle | undefined): I18nText | undefined {
  if (title === undefined) return undefined;
  return typeof title === 'string' ? { key: title, ns: '' } : title;
}

/** Each offered action's key, with the resource and action a permission check names. */
export interface BusinessAction {
  readonly option: AgentActionOption;
  readonly resource: ResourceRef;
  readonly action: string;
}

/** Page entries live outside the resource registry. Human-only metadata is for the exclusion list only. */
export function businessActions(
  authz: AppAuthorization,
): readonly BusinessAction[] {
  const found: BusinessAction[] = [];
  for (const item of authz.resources.list()) {
    const resource = { type: 'resource', id: item.id };
    const surface = item.surface ?? 'app';
    const pages = (item.usedOn ?? []).map((page) =>
      typeof page === 'string' ? page : page.page,
    );
    for (const [name, action] of Object.entries(item.actions)) {
      const reason = i18n(item.humanOnly ?? action.humanOnly);
      const title = i18n(action.title);
      const description = i18n(action.description);
      found.push({
        resource,
        action: name,
        option: {
          key: item.id + '/' + name,
          group: item.id,
          surface,
          groupTitle: i18n(item.title)!,
          ...(title ? { title } : {}),
          ...(description ? { description } : {}),
          ...(action.risk ? { risk: action.risk } : {}),
          ...(pages.length ? { pages } : {}),
          ...(reason
            ? { grantable: false, reason }
            : surface !== 'settings' && action.agentDefault
              ? { defaultOn: true }
              : {}),
        },
      });
    }
  }
  return found;
}

/**
 * Whether an agent that follows its person's business permissions (`caller_business`) takes an action: settings and
 * high-risk actions are only for an agent they were ticked for.
 */
function followsCaller(
  surface: string | undefined,
  risk: ResourceActionRisk | undefined,
): boolean {
  return (surface ?? 'app') !== 'settings' && risk !== 'high';
}

/** Re-evaluate the waking user's permissions, including key scope and surface prerequisites, for each call. */
export function businessActionGate(authz: AppAuthorization): ActionGate {
  return {
    async allowed(identity: CallerIdentity) {
      const agent = identity.agent;
      const isOnlineAgent = identity.onlineAgent === true;
      const enforceAgent =
        identity.kind === 'run' || isOnlineAgent || agent !== undefined;
      if (isOnlineAgent && agent?.status === 'disabled')
        return new Set<string>();
      const followCallerBusiness =
        enforceAgent &&
        (agent ? agent.actionScope === 'caller_business' : isOnlineAgent);
      const wanted =
        enforceAgent && !followCallerBusiness
          ? new Set(agent?.actions ?? [])
          : undefined;
      const candidates = businessActions(authz).filter(({ option }) => {
        if (!enforceAgent) return true;
        if (option.grantable === false) return false;
        if (followCallerBusiness)
          return followsCaller(option.surface, option.risk);
        return wanted!.has(option.key);
      });
      if (!candidates.length) return new Set<string>();
      const principal = { type: 'user', id: identity.userId };
      const context = authz.for({
        principal,
        subjects: [
          { type: 'authenticated', id: '*' },
          ...(await authz.subjects.resolveFor(principal)),
        ],
        ...(identity.keyScope ? { keyScope: identity.keyScope } : {}),
      });
      const held = await Promise.all(
        candidates.map((entry) =>
          context.can({ resource: entry.resource, action: entry.action }),
        ),
      );
      return new Set(
        candidates
          .filter((_, index) => held[index])
          .map((entry) => entry.option.key),
      );
    },
  };
}

/**
 * A run or OnlineAgent can call a route directly, without asking for a manifest. Limit it to its saved, grantable
 * actions here (or business actions that are not high-risk when `actionScope` is `caller_business`, always blocking
 * human-only actions). Never return true: authentication still checks the route's credential schemes and the route checks the
 * waking user's current permissions and record scope.
 */
export function runActionPolicy(
  authz: AppAuthorization,
  services: { readonly actions: AgentActionCatalog; readonly gate: CallerGate },
): CredentialRoutePolicy {
  return (context, credential) => {
    if (services.gate.custom()) return;
    const isRun = credential.type === RUN_CREDENTIAL;
    const isOnlineAgent = credential.type === ONLINE_AGENT_CREDENTIAL;
    if (!isRun && !isOnlineAgent) return;
    const { action, requiresAll, requiresAny } =
      declaredRouteActionsOf(context);
    const runData = isRun
      ? (credential.data as RunCredentialData | undefined)
      : undefined;
    const onlineData = isOnlineAgent
      ? (credential.data as OnlineAgentCredentialData | undefined)
      : undefined;
    const agent = isRun ? runData?.agent : onlineData?.agent;
    const allowed = (key: string): boolean => {
      if (services.actions.provided()) return false;
      const separator = key.lastIndexOf('/');
      if (separator < 1) return false;
      const resourceId = key.slice(0, separator);
      const actionName = key.slice(separator + 1);
      const resource = authz.resources.get(resourceId);
      const registered = authz.resources.getAction(resourceId, actionName);
      if (!registered) return false;
      if ((resource?.humanOnly ?? registered.humanOnly) !== undefined)
        return false;
      if (isRun) {
        if (!agent) return false;
        if (runData?.run.run.parentRunId && !isReadingAction(key)) return false;
        if (agent.actionScope === 'caller_business')
          return followsCaller(resource?.surface, registered.risk);
        return agent.actions?.includes(key) ?? false;
      }
      if (!agent) {
        if (onlineData?.strictAgent) return false;
        return followsCaller(resource?.surface, registered.risk);
      }
      if (agent.status === 'disabled') return false;
      if (agent.actionScope === 'caller_business')
        return followsCaller(resource?.surface, registered.risk);
      return agent.actions?.includes(key) ?? false;
    };
    if (
      action &&
      action !== RUN_SELF_ACTION &&
      action !== AGENTS_VIEW_ACTION &&
      !allowed(action)
    )
      return false;
    if (
      requiresAll !== undefined &&
      (!Array.isArray(requiresAll) || !requiresAll.every(allowed))
    )
      return false;
    if (
      requiresAny !== undefined &&
      (!Array.isArray(requiresAny) ||
        (requiresAny.length && !requiresAny.some(allowed)))
    )
      return false;
  };
}

/**
 * Installs both fallbacks; returns what removes them. Each stands down while the application provides the other's
 * counterpart, so an application that wired only its catalog or only its gate keeps exactly what it had: the plugin's
 * own universal actions besides what it provides, and keys from one source are never matched against the other's.
 */
export function installBusinessActionFallbacks(
  authz: AppAuthorization,
  services: {
    readonly actions: AgentActionCatalog;
    readonly gate: CallerGate;
  },
): () => void {
  const gate = businessActionGate(authz);
  const releases = [
    services.actions.fallback(() =>
      services.gate.custom()
        ? []
        : businessActions(authz).map((entry) => entry.option),
    ),
    services.gate.fallback({
      allowed: (identity) =>
        services.actions.provided()
          ? Promise.resolve(new Set<string>())
          : gate.allowed(identity),
    }),
  ];
  return () => {
    for (const release of releases) release();
  };
}
