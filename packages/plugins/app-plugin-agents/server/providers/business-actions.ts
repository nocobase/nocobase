/**
 * The business actions agents work with when the application wires none of its own: what the other plugins register
 * with the authorization plugin. Every business a plugin places under Business in the permission workspace offers its
 * actions; an action marked `agentDefault` is one every agent has, and a `humanOnly` one is listed only to show that no
 * agent takes it. A person holds the actions their roles grant (within an API key's scope); an agent's run holds those
 * every agent has that the person who woke it holds. Composites, settings and pages are the application's and are not
 * offered. The two answer together or not at all: an application that provides either the catalog or the gate keeps
 * its own wiring for both (`installBusinessActionFallbacks`).
 */
import type { AppAuthorization } from '@nocobase/app-plugin-authorization';
import type {
  AuthorizationTitle,
  ResourceRef,
} from '@nocobase/authorization/core';

import type { AgentActionOption } from '../../shared/agents.js';
import type { I18nText } from '../../shared/i18n.js';
import type { AgentActionCatalog } from '../core/agents/actions.js';
import type {
  ActionGate,
  CallerGate,
  CallerIdentity,
} from '../core/callers/index.js';

/** The workspace section plugins place their businesses in. */
const BUSINESS_SECTION = 'business';
/** The core's reserved type of the application's composite businesses. */
const COMPOSITE_TYPE = 'composite';

/** A title as agents show it; a plain string is its own key, which the client shows when nothing translates it. */
function i18n(title: AuthorizationTitle | undefined): I18nText | undefined {
  if (title === undefined) return undefined;
  return typeof title === 'string' ? { key: title, ns: '' } : title;
}

/**
 * The subsection an item is listed in, as the permission workspace lists it: its own placement, else its type's
 * default section (`authz.ui.defaultSection`); undefined for an item the workspace does not show.
 */
function sectionOf(
  authz: AppAuthorization,
  resource: ResourceRef,
  defaultSection: string | undefined,
): string | undefined {
  const placed = authz.ui.placementOf(resource);
  if (placed && authz.ui.sections.isSubsection(placed.section))
    return placed.section;
  return defaultSection === undefined
    ? undefined
    : authz.ui.sections.other(defaultSection);
}

/** Whether a subsection is under Business. */
function inBusiness(authz: AppAuthorization, section: string): boolean {
  return authz.ui.sections.get(section)?.parent === BUSINESS_SECTION;
}

/** Each offered action's key, with the resource and action a permission check names. */
export interface BusinessAction {
  readonly option: AgentActionOption;
  readonly resource: ResourceRef;
  readonly action: string;
}

export interface BusinessActionsOptions {
  /**
   * Told when two resource types offer the same key (an item id and action both use): the first registered is kept
   * and the other left out, so a person's grant on one never counts for the other.
   */
  readonly onConflict?: (key: string, kept: string, skipped: string) => void;
}

/** The business actions the other plugins register, in their registration order. */
export function businessActions(
  authz: AppAuthorization,
  options: BusinessActionsOptions = {},
): readonly BusinessAction[] {
  const found: BusinessAction[] = [];
  const typeOfKey = new Map<string, string>();
  for (const type of authz.resourceTypes.list()) {
    if (type.type === COMPOSITE_TYPE || !type.items) continue;
    const defaultSection = authz.ui.defaultSectionOf(type.type);
    for (const item of type.items.list()) {
      const resource = { type: type.type, id: item.id };
      const section = sectionOf(authz, resource, defaultSection);
      if (section === undefined || !inBusiness(authz, section)) continue;
      const groupTitle = i18n(item.title);
      for (const action of item.actions) {
        const key = `${item.id}/${action.name}`;
        const owner = typeOfKey.get(key);
        if (owner !== undefined) {
          if (owner !== type.type) options.onConflict?.(key, owner, type.type);
          continue;
        }
        typeOfKey.set(key, type.type);
        const title = i18n(action.title);
        const description = i18n(action.description);
        const reason = i18n(action.humanOnly);
        found.push({
          resource,
          action: action.name,
          option: {
            key,
            group: item.id,
            ...(groupTitle ? { groupTitle } : {}),
            ...(title ? { title } : {}),
            ...(description ? { description } : {}),
            ...(reason
              ? { grantable: false, reason }
              : action.agentDefault === true
                ? { defaultOn: true }
                : {}),
          },
        });
      }
    }
  }
  return found;
}

/**
 * Who may do what without the application's own gate: a person, the business actions they hold; an agent's run, of
 * those every agent has (`catalog.defaults()`), the ones the person who woke it holds.
 */
export function businessActionGate(
  authz: AppAuthorization,
  catalog: Pick<AgentActionCatalog, 'defaults'>,
  options: BusinessActionsOptions = {},
): ActionGate {
  return {
    async allowed(identity: CallerIdentity) {
      const all = businessActions(authz, options);
      const wanted =
        identity.kind === 'run' ? new Set(catalog.defaults()) : undefined;
      const candidates = all.filter(
        (entry) => !wanted || wanted.has(entry.option.key),
      );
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
  warn: (message: string) => void = (message) => console.warn(message),
): () => void {
  const warned = new Set<string>();
  const options: BusinessActionsOptions = {
    onConflict: (key, kept, skipped) => {
      if (warned.has(key)) return;
      warned.add(key);
      warn(
        `Agents: resource types ${kept} and ${skipped} both offer the business action ${key}; ${skipped}'s is left out. Give the items distinct ids.`,
      );
    },
  };
  const gate = businessActionGate(authz, services.actions, options);
  const releases = [
    services.actions.fallback(() =>
      services.gate.custom()
        ? []
        : businessActions(authz, options).map((entry) => entry.option),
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
