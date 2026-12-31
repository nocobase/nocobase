import {
  findConfigReferences,
  namedEntryConfig,
  previewNamedEntries,
  type AppConfigAccessor,
  type AppConfigItem,
  type ConfigNamedEntryField,
  type NamedEntryChangePlan,
  type NamedEntryInspection,
} from '@nocobase/app-server/config';
import type { ConfigMap } from '@nocobase/config';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import { isDeepStrictEqual } from 'node:util';

import type {
  ActiveAuthenticatorView,
  AuthenticatorChange,
  AuthenticatorCreateInput,
  AuthenticatorFieldView,
  AuthenticatorListMeta,
  AuthenticatorReferenceView,
  AuthenticatorTestInput,
  AuthenticatorTestOutcome,
  AuthenticatorUpdateInput,
  AuthenticatorView,
  SignInEntryView,
} from '../../shared/authenticators.js';
import type { AuthenticationProviderSummary } from '../../shared/settings.js';
import {
  authenticatorError,
  lastSignInMethodError,
  serverText,
  type RequestText,
} from '../request-text.js';
import {
  describeFailure,
  type AuthenticatorCompileSnapshot,
} from './compile.js';
import { secretsToEnterAgain, valueAt } from './kept-secrets.js';
import type { SignInMethodDefinition } from '../sign-in-methods.js';
import type {
  AuthenticatorBuildContext,
  AuthenticatorEntry,
  AuthenticatorSettingField,
  AuthenticatorType,
  AuthenticatorTypeRegistry,
} from './types.js';

const GROUP = 'auth.authenticators';
/** The sources of the user sync plugin, which know people by the same external ids sign-in does. */
const SYNC_SOURCES = 'userSync.sources';
/** How often one person may test a connection: each test reaches a system outside the application. */
const TESTS_PER_MINUTE = 10;
/** The longest a type's own `test()` may take before the test counts as failed. */
const TEST_TIMEOUT_MS = 30_000;

/** The settings that name an authenticator and have a text of their own, by section. */
const USED_BY: Readonly<Record<string, string | undefined>> = {
  'notification.channels': 'authenticators.usedBy.notificationChannel',
  'userSync.sources': 'authenticators.usedBy.userSync',
};

export interface AuthenticatorAdministrationOptions {
  readonly config: AppConfigAccessor;
  readonly types: AuthenticatorTypeRegistry;
  /** The authenticators the running Better Auth has, and why the last change of them was not taken over. */
  readonly running: () => {
    readonly snapshot: AuthenticatorCompileSnapshot;
    readonly failure?: string;
  };
  /**
   * Compiles entries completely, Better Auth's own checks included, without using them. Throws when Better Auth refuses
   * them.
   */
  readonly check: (authenticators: ConfigMap) => AuthenticatorCompileSnapshot;
  readonly context: (name: string) => AuthenticatorBuildContext;
  /** How many accounts are linked under each of the provider ids; an id without accounts may be left out. */
  readonly linkedAccounts: (
    providerIds: readonly string[],
  ) => Promise<ReadonlyMap<string, number>>;
  /** Counts a connection test and returns how many the person has run in the current minute. */
  readonly countTest: (userId: string) => Promise<number>;
  readonly hiddenProviders: () => ReadonlySet<string>;
  /** Whether people sign in with a password now. */
  readonly passwordSignIn: () => boolean;
  /** The complete single sign-on and social providers in use, from the authenticators and the application's code. */
  readonly completeProviders: () => Promise<readonly string[]>;
  /** The sign-in methods other plugins added. */
  readonly signInMethods: () => readonly SignInMethodDefinition[];
}

/** What the `/api/authentication/settings/authenticators` routes and `GET /api/authentication/signIn` do. */
export interface AuthenticatorAdministration {
  list(
    text: RequestText,
    options: { readonly canConfigure: boolean },
  ): Promise<{
    readonly data: readonly AuthenticatorView[];
    readonly meta: AuthenticatorListMeta;
  }>;
  create(
    text: RequestText,
    input: AuthenticatorCreateInput,
    actor: string,
  ): Promise<AuthenticatorChange>;
  update(
    text: RequestText,
    name: string,
    input: AuthenticatorUpdateInput,
    actor: string,
  ): Promise<AuthenticatorChange>;
  remove(
    text: RequestText,
    name: string,
    revision: string,
    actor: string,
  ): Promise<AuthenticatorChange>;
  test(
    text: RequestText,
    name: string,
    input: AuthenticatorTestInput,
  ): Promise<AuthenticatorTestOutcome>;
  /**
   * Whether somebody could still sign in without an authenticator, or without the password form when none is named:
   * through the password form, another entry of the sign-in page, a complete provider in the application's code or an
   * enabled method of another plugin. An entry that needs another way in first (`countsAsFallbackSignIn: false`) does
   * not count.
   */
  hasOtherSignInMethod(excludingAuthenticator?: string): Promise<boolean>;
  /** Refuses a person's connection tests beyond the limit. */
  admitTest(text: RequestText, userId: string): Promise<void>;
  /** The entries of the sign-in page. */
  signIn(text: RequestText): readonly SignInEntryView[];
  /** The authenticators in use, whether or not they have an entry on the sign-in page. */
  active(text: RequestText): readonly ActiveAuthenticatorView[];
  /** What the authenticators in use tell about the providers they configure, by provider id. */
  providers(
    text: RequestText,
  ): ReadonlyMap<
    string,
    Pick<AuthenticationProviderSummary, 'authenticatorType' | 'label'>
  >;
}

export const authenticatorAdministrationToken: ServiceToken<AuthenticatorAdministration> =
  createServiceToken<AuthenticatorAdministration>(
    '@nocobase/app/authentication/authenticator-administration',
  );

export function createAuthenticatorAdministration(
  options: AuthenticatorAdministrationOptions,
): AuthenticatorAdministration {
  const { config, types } = options;
  const entriesOf = namedEntryConfig(config, GROUP);
  const group = () =>
    config.namedEntries?.().find(({ path }) => path === GROUP);
  /** The fields the configuration accepts for a type besides `enabled`, which decide what is a secret. */
  const declaredFields = (
    type: string,
    variants = group()?.variants ?? {},
  ): readonly ConfigNamedEntryField[] => {
    return Object.hasOwn(variants, type)
      ? variants[type].fields.filter(({ path }) => path !== 'enabled')
      : [];
  };
  const configured = (): Readonly<
    Record<string, AuthenticatorEntry | undefined>
  > => config.get(GROUP) ?? {};
  /** An entry's name on the sign-in page, in the language of the request. */
  const signInLabel = (
    text: RequestText,
    {
      name,
      type,
      label,
    }: Pick<
      AuthenticatorCompileSnapshot['publicSignIn'][number],
      'name' | 'type' | 'label'
    >,
  ): string => text(label ?? types.get(type)?.label ?? name);
  const entryOf = (name: string): AuthenticatorEntry | undefined => {
    const entries = configured();
    return Object.hasOwn(entries, name) ? entries[name] : undefined;
  };
  const providerIdOf = (name: string, entry: AuthenticatorEntry): string =>
    types.get(entry.type)?.providerId?.(entry, name) ?? name;
  const referencesTo = (
    text: RequestText,
    name: string,
  ): AuthenticatorReferenceView[] =>
    findConfigReferences(config, GROUP, name).map((reference) => {
      const owner = reference.name ?? reference.path;
      const usedBy = USED_BY[reference.section];
      // A sync source has a random key, which means nothing to people; its name is a setting.
      const shown =
        (reference.section === 'userSync.sources' &&
          config.get<string>(`${reference.section}.${owner}.name`)) ||
        owner;
      return {
        section: reference.section,
        name: owner,
        label: usedBy
          ? text(serverText(usedBy), { name: shown })
          : `${reference.section}: ${owner}`,
      };
    });
  /** The sync sources that take their connection from an authenticator, by the name an administrator gave them. */
  const syncSourcesUsing = (name: string): AuthenticatorReferenceView[] =>
    findConfigReferences(config, GROUP, name)
      .filter(({ section }) => section === SYNC_SOURCES)
      .map(({ section, path, name: id = path }) => {
        const label = config.get(`${section}.${id}.name`);
        return {
          section,
          name: id,
          label: typeof label === 'string' && label.trim() ? label : id,
        };
      });
  const requireWritable = (text: RequestText): void => {
    if (!config.update || !config.layers || !config.isStored)
      throw authenticatorError(text, {
        status: 'FAILED_PRECONDITION',
        reason: 'AUTHENTICATION_SETTINGS_READ_ONLY',
        key: 'readOnly',
      });
  };
  const requireEntry = (
    text: RequestText,
    name: string,
  ): {
    readonly entry: AuthenticatorEntry;
    readonly inspection: NamedEntryInspection;
  } => {
    const entry = entryOf(name);
    const inspection = entriesOf.inspectOne(name);
    if (!entry || !inspection)
      throw authenticatorError(text, {
        status: 'NOT_FOUND',
        reason: 'AUTHENTICATION_AUTHENTICATOR_NOT_FOUND',
        key: 'notFound',
        params: { name },
      });
    return { entry, inspection };
  };
  const invalid = (text: RequestText, name: string, message: string) =>
    authenticatorError(text, {
      status: 'INVALID_ARGUMENT',
      reason: 'CONFIG_INVALID',
      key: 'invalid',
      params: { name, message },
      metadata: {
        paths: [{ path: `${GROUP}.${name}`, reason: 'invalid', message }],
      },
    });

  /** Drops what a form leaves out on purpose: an empty or masked secret means the saved one. */
  const withoutKeptSecrets = (
    type: string,
    values: Readonly<Record<string, unknown>>,
  ): Record<string, unknown> => {
    const secrets = declaredFields(type).filter(({ secret }) => secret);
    const result = structuredClone(values) as Record<string, unknown>;
    for (const { path } of secrets) {
      const value = valueAt(result, path);
      if (value === '' || value === '[redacted]') removeAt(result, path);
    }
    return result;
  };

  /** Why a value typed into a field cannot be used, in the request's language. */
  const fieldProblem = (
    text: RequestText,
    type: string,
    values: Readonly<Record<string, unknown>>,
  ): string | undefined => {
    for (const { path, label, validate } of types.get(type)?.fields ?? []) {
      const value = valueAt(values, path);
      const problem =
        value === undefined || value === null ? null : validate?.(value);
      if (problem) return text(problem, { label: text(label) });
    }
    return undefined;
  };

  /** The secrets a change keeps although it leads to another server than the one they were entered for. */
  const secretsRequired = (
    name: string,
    next: AuthenticatorEntry,
    entered: Readonly<Record<string, unknown>>,
    testing = false,
  ): readonly string[] =>
    secretsToEnterAgain({
      next,
      entered,
      testing,
      known: [
        entryOf(name),
        previewNamedEntries(config, GROUP, {
          changes: [{ op: 'unset', path: `${GROUP}.${name}` }],
        })[name] as AuthenticatorEntry | undefined,
      ],
      secrets: declaredFields(next.type)
        .filter(({ secret }) => secret)
        .map(({ path }) => path),
    });

  /**
   * Checks a change completely, then saves it. The configuration's own validation runs first, which also refuses a
   * stale revision; then the entries the change leads to are compiled as the running application would.
   */
  const save = async (
    text: RequestText,
    name: string,
    plan: NamedEntryChangePlan,
    revision: string,
    actor: string,
  ): Promise<AuthenticatorChange> => {
    const update = { expectedRevision: revision, actor };
    const next = previewNamedEntries(config, GROUP, plan);
    const target = Object.hasOwn(next, name)
      ? (next[name] as AuthenticatorEntry)
      : undefined;
    await entriesOf.commit(plan, { ...update, dryRun: true });
    // Nothing of an entry that is off reaches Better Auth, so turning one off is never refused here.
    if (target && target.enabled !== false) {
      let checked: AuthenticatorCompileSnapshot;
      try {
        checked = options.check(next);
      } catch (error) {
        throw invalid(text, name, describeFailure(error, target));
      }
      const running = options.running().snapshot.entries;
      for (const entry of checked.entries.values())
        if (
          entry.status === 'error' &&
          (entry.name === name || running.get(entry.name)?.status === 'active')
        )
          throw invalid(text, entry.name, entry.diagnostic ?? '');
    }
    const result = await entriesOf.commit(plan, update);
    const outcome = target ? stateOf(name, target) : undefined;
    const shadowed = result.shadowed.map(({ path }) => path);
    const hint =
      outcome?.status === 'error'
        ? text(serverText('authenticators.hints.savedNotInUse'), {
            message: outcome.diagnostic ?? '',
          })
        : shadowed.length
          ? text(serverText('authenticators.hints.shadowed'), {
              paths: result.shadowed
                .map(({ path, variable }) =>
                  variable ? `${path} (${variable})` : path,
                )
                .join(', '),
            })
          : undefined;
    return {
      takesEffect: shadowed.length ? 'shadowed' : 'now',
      ...(hint ? { hint } : {}),
      shadowed,
      status: outcome?.status ?? null,
    };
  };

  /** What the running application does with an entry, which may not be what the configuration asks for. */
  const stateOf = (
    name: string,
    entry: AuthenticatorEntry,
  ): Pick<AuthenticatorView, 'status' | 'diagnostic'> => {
    const { snapshot, failure } = options.running();
    const found = snapshot.entries.get(name);
    const expected = entry.enabled === false ? 'disabled' : 'active';
    if (found?.status === 'error')
      return { status: 'error', diagnostic: found.diagnostic };
    if (found?.status === expected && !failure)
      return { status: expected, diagnostic: null };
    return {
      status: found?.status === expected ? expected : 'error',
      diagnostic: failure ?? null,
    };
  };

  const describeEntry = (
    text: RequestText,
    name: string,
    entry: AuthenticatorEntry,
    inspection: NamedEntryInspection,
    items: ReadonlyMap<string, AppConfigItem>,
    linkedAccountCount: number,
    variants: NonNullable<ReturnType<typeof group>>['variants'],
  ): AuthenticatorView => {
    const definition = types.get(entry.type);
    const path = `${GROUP}.${name}`;
    const values: Record<string, unknown> = {};
    const secrets: Record<string, boolean> = {};
    for (const field of declaredFields(entry.type, variants)) {
      const value = valueAt(entry, field.path);
      if (field.secret) secrets[field.path] = hasValue(value);
      else if (value !== undefined)
        // The redacted view: a value that repeats a secret, or carries a credential in a URL, stays hidden.
        setAt(
          values,
          field.path,
          items.get(`${path}.${field.path}`)?.value ?? null,
        );
    }
    let callbackHints: AuthenticatorView['callbackHints'] = [];
    try {
      callbackHints =
        definition
          ?.callbackHints?.(entry, options.context(name))
          .map(({ label, value }) => ({ label: text(label), value })) ?? [];
    } catch {
      // An incomplete entry has nothing to register yet.
    }
    return {
      name,
      type: entry.type,
      typeLabel: definition?.label ? text(definition.label) : entry.type,
      enabled: entry.enabled !== false,
      ...stateOf(name, entry),
      source: sourceOf(items.get(`${path}.type`)),
      deletable: inspection.deletable,
      restorable: inspection.inDeployment && inspection.stored,
      values,
      secrets,
      readonlyFields: inspection.readonlyFields,
      callbackHints,
      linkedAccountCount,
      usedBy: referencesTo(text, name),
      testable: !!definition?.test,
    };
  };

  /** A form's fields: what the type describes, then anything else that can be changed at runtime. */
  const describeFields = (
    text: RequestText,
    definition: AuthenticatorType,
    variants: NonNullable<ReturnType<typeof group>>['variants'],
  ): AuthenticatorFieldView[] => {
    const { app } = options.context(definition.type);
    const declared = new Map(
      declaredFields(definition.type, variants).map((field) => [
        field.path,
        field,
      ]),
    );
    const described = new Map(
      definition.fields?.map((field) => [field.path, field]),
    );
    return [
      ...described.keys(),
      ...[...declared.keys()].filter((path) => !described.has(path)),
    ]
      .filter((path) => declared.get(path)?.writable)
      .map((path) =>
        describeField(text, declared.get(path)!, described.get(path), app),
      );
  };

  /** The authenticators people sign in with, leaving out hidden ones and those that need another way in first. */
  const primaryEntries = () => {
    const hidden = options.hiddenProviders();
    return options
      .running()
      .snapshot.publicSignIn.filter(
        ({ name, provider, countsAsFallbackSignIn }) =>
          countsAsFallbackSignIn !== false && !hidden.has(provider ?? name),
      );
  };
  /** The enabled methods of other plugins with an entry on the sign-in page, with the authenticators behind each. */
  const externalMethods = () => {
    const { entries, publicSignIn } = options.running().snapshot;
    return options
      .signInMethods()
      .filter(
        (method) =>
          method.signInEntry &&
          method.describe().status === 'enabled' &&
          !publicSignIn.some(
            ({ type, countsAsFallbackSignIn }) =>
              type === method.authenticatorType &&
              countsAsFallbackSignIn === false,
          ),
      )
      .map(({ authenticatorType }) =>
        [...entries.values()]
          .filter(
            ({ type, status }) =>
              type === authenticatorType && status === 'active',
          )
          .map(({ name }) => name),
      );
  };
  const hasOtherSignInMethod = async (
    excludingAuthenticator?: string,
  ): Promise<boolean> => {
    if (excludingAuthenticator !== undefined && options.passwordSignIn())
      return true;
    if (primaryEntries().some(({ name }) => name !== excludingAuthenticator))
      return true;
    if (
      externalMethods().some(
        (names) =>
          !names.length ||
          names.some((name) => name !== excludingAuthenticator),
      )
    )
      return true;
    const { managedProviderIds } = options.running().snapshot;
    return (await options.completeProviders()).some(
      (id) => !managedProviderIds.has(id),
    );
  };
  /** Refuses to take away the authenticator that is the last way to sign in. */
  const keepSignInPossible = async (
    text: RequestText,
    name: string,
  ): Promise<void> => {
    const signsIn =
      primaryEntries().some((entry) => entry.name === name) ||
      externalMethods().some((names) => names.includes(name));
    if (signsIn && !(await hasOtherSignInMethod(name)))
      throw lastSignInMethodError(text);
  };

  return {
    hasOtherSignInMethod,

    async list(text, { canConfigure }) {
      const items = new Map(config.items?.().map((item) => [item.path, item]));
      const inspections = new Map(
        entriesOf.inspect().map((entry) => [entry.name, entry]),
      );
      const entries = Object.entries(configured()).flatMap(([name, entry]) => {
        const inspection = inspections.get(name);
        return entry && inspection ? [{ name, entry, inspection }] : [];
      });
      const counts = await options.linkedAccounts([
        ...new Set(entries.map(({ name, entry }) => providerIdOf(name, entry))),
      ]);
      const status = config.status?.();
      const storeEnabled = !!status && status.store.name !== 'none';
      const schema = group();
      const writable = schema?.writable === true;
      const variants = schema?.variants ?? {};
      return {
        data: entries.map(({ name, entry, inspection }) =>
          describeEntry(
            text,
            name,
            entry,
            inspection,
            items,
            counts.get(providerIdOf(name, entry)) ?? 0,
            variants,
          ),
        ),
        meta: {
          total: entries.length,
          authenticatorTypes: types.list().map((definition) => {
            const { type, multiple = false, identityFields = [] } = definition;
            return {
              type,
              label: definition.label ? text(definition.label) : type,
              multiple,
              addable:
                writable &&
                Object.hasOwn(variants, type) &&
                (multiple || !entries.some(({ entry }) => entry.type === type)),
              testable: !!definition.test,
              identityFields,
              fields: describeFields(text, definition, variants),
            };
          }),
          configuration: {
            revision: config.revisions?.().store ?? '',
            storeEnabled,
            canConfigure,
          },
        },
      };
    },

    async create(text, { revision, name, type, enabled, values = {} }, actor) {
      requireWritable(text);
      if (entryOf(name) || entriesOf.inspectOne(name))
        throw authenticatorError(text, {
          status: 'ALREADY_EXISTS',
          reason: 'AUTHENTICATION_AUTHENTICATOR_NAME_TAKEN',
          key: 'nameTaken',
          params: { name },
        });
      const definition = types.get(type);
      if (!definition || !Object.hasOwn(group()?.variants ?? {}, type))
        throw authenticatorError(text, {
          status: 'INVALID_ARGUMENT',
          reason: 'AUTHENTICATION_AUTHENTICATOR_TYPE_UNKNOWN',
          key: 'typeUnknown',
          params: { type },
        });
      const existing = Object.entries(configured()).find(
        ([, entry]) => entry?.type === type,
      )?.[0];
      if (!definition.multiple && existing !== undefined)
        throw authenticatorError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'AUTHENTICATION_AUTHENTICATOR_SINGLETON_EXISTS',
          key: 'singletonExists',
          params: { name: existing },
          metadata: { name: existing },
        });
      const problem = fieldProblem(text, type, values);
      if (problem) throw invalid(text, name, problem);
      const plan = entriesOf.planCreate(name, {
        ...withoutKeptSecrets(type, values),
        type,
        ...(enabled === undefined ? {} : { enabled }),
      });
      return save(text, name, plan, revision, actor);
    },

    async update(text, name, input, actor) {
      requireWritable(text);
      const { entry, inspection } = requireEntry(text, name);
      if (input.restore && !inspection.inDeployment)
        throw authenticatorError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'AUTHENTICATION_AUTHENTICATOR_NOT_RESTORABLE',
          key: 'notRestorable',
          params: { name },
        });
      const values = withoutKeptSecrets(entry.type, input.values ?? {});
      const problem = fieldProblem(text, entry.type, values);
      if (problem) throw invalid(text, name, problem);
      const plan: NamedEntryChangePlan = input.restore
        ? {
            changes: inspection.stored
              ? [{ op: 'unset', path: inspection.path }]
              : [],
            shadowed: [],
          }
        : entriesOf.planPatch(name, {
            ...values,
            ...(input.enabled === undefined ? {} : { enabled: input.enabled }),
          });
      const next = previewNamedEntries(config, GROUP, plan)[
        name
      ] as AuthenticatorEntry;
      const secrets = secretsRequired(name, next, input.restore ? {} : values);
      if (secrets.length)
        throw authenticatorError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'AUTHENTICATION_AUTHENTICATOR_SECRET_REQUIRED',
          key: 'secretRequired',
          metadata: { fields: secrets },
        });
      if (next.enabled === false) await keepSignInPossible(text, name);
      if (!input.confirmIdentityChange) {
        const fields = (types.get(entry.type)?.identityFields ?? []).filter(
          (path) =>
            !isDeepStrictEqual(
              identityValue(valueAt(entry, path)),
              identityValue(valueAt(next, path)),
            ),
        );
        const id = providerIdOf(name, entry);
        const linkedAccountCount = fields.length
          ? ((await options.linkedAccounts([id])).get(id) ?? 0)
          : 0;
        const usedBy = fields.length ? syncSourcesUsing(name) : [];
        if (linkedAccountCount > 0 || usedBy.length)
          throw authenticatorError(text, {
            status: 'FAILED_PRECONDITION',
            reason: 'AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED',
            key: !usedBy.length
              ? 'identityChange'
              : linkedAccountCount > 0
                ? 'identityChangeLinkedAndUsedBy'
                : 'identityChangeUsedBy',
            params: {
              total: linkedAccountCount,
              names: usedBy.map(({ label }) => label).join(', '),
            },
            metadata: { linkedAccountCount, fields, usedBy },
          });
      }
      return save(text, name, plan, input.revision, actor);
    },

    async remove(text, name, revision, actor) {
      requireWritable(text);
      requireEntry(text, name);
      const plan = entriesOf.planDelete(name);
      if (!plan.ok)
        throw authenticatorError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'AUTHENTICATION_AUTHENTICATOR_NOT_DELETABLE',
          key: 'notDeletable',
          params: { name },
        });
      const usedBy = referencesTo(text, name);
      if (usedBy.length)
        throw authenticatorError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'AUTHENTICATION_AUTHENTICATOR_IN_USE',
          key: 'inUse',
          params: { name, labels: usedBy.map(({ label }) => label).join(', ') },
          metadata: { usedBy },
        });
      await keepSignInPossible(text, name);
      return save(text, name, plan, revision, actor);
    },

    async admitTest(text, userId) {
      if ((await options.countTest(userId)) > TESTS_PER_MINUTE)
        throw authenticatorError(text, {
          status: 'RESOURCE_EXHAUSTED',
          reason: 'AUTHENTICATION_AUTHENTICATOR_TEST_LIMITED',
          key: 'testLimited',
        });
    },

    async test(text, name, { type, values = {} }) {
      const saved = entryOf(name);
      const draftOf = type ?? saved?.type;
      if (draftOf === undefined) requireEntry(text, name);
      const definition = types.get(draftOf!);
      if (!definition?.test)
        throw authenticatorError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'AUTHENTICATION_AUTHENTICATOR_TEST_UNSUPPORTED',
          key: 'testUnsupported',
          params: { type: draftOf! },
        });
      const draft = withoutKeptSecrets(draftOf!, values);
      // The saved secrets of an entry belong to its own type; another type's draft starts from nothing.
      const entry = (
        saved?.type === draftOf && config.layers
          ? previewNamedEntries(
              config,
              GROUP,
              entriesOf.planPatch(name, draft),
            )[name]
          : { ...draft, type: draftOf }
      ) as AuthenticatorEntry;
      if (config.layers && secretsRequired(name, entry, draft, true).length)
        return {
          ok: false,
          code: 'SECRET_REQUIRED',
          message: text(serverText('authenticators.errors.secretRequired')),
        };
      const problem = fieldProblem(text, draftOf!, draft);
      if (problem)
        return { ok: false, code: 'INVALID_SETTINGS', message: problem };
      const context = options.context(name);
      try {
        definition.build(entry, context);
      } catch (error) {
        return {
          ok: false,
          code: 'INVALID_SETTINGS',
          message: describeFailure(error, entry),
        };
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const { ok, code, message } = await Promise.race([
          definition.test(entry, {
            ...context,
            restrictDiscovery:
              entry.type === 'oidc' &&
              entry.clientSecret !== draft.clientSecret &&
              entry.discoveryUrl !== saved?.discoveryUrl,
          }),
          new Promise<never>((_resolve, reject) => {
            timer = setTimeout(
              () => reject(new Error('timeout')),
              TEST_TIMEOUT_MS,
            );
          }),
        ]);
        const shown = message
          ? describeFailure(new Error(text(message)), entry)
          : undefined;
        return ok
          ? { ok, ...(shown ? { message: shown } : {}) }
          : {
              ok,
              code: code ?? 'FAILED',
              message: shown ?? text(serverText('authenticators.test.failed')),
            };
      } catch (error) {
        return {
          ok: false,
          code: 'FAILED',
          message: describeFailure(error, entry),
        };
      } finally {
        clearTimeout(timer);
      }
    },

    active(text) {
      const { entries, publicSignIn } = options.running().snapshot;
      const shown = new Map(publicSignIn.map((entry) => [entry.name, entry]));
      return [...entries.values()]
        .filter(({ status }) => status === 'active')
        .map(({ name, type }) => ({
          name,
          type,
          label: text(shown.get(name)?.label ?? types.get(type)?.label ?? name),
        }));
    },

    providers(text) {
      const { entries, publicSignIn } = options.running().snapshot;
      return new Map(
        [...entries.values()].flatMap(({ name, type, providerIds }) => {
          const shown = publicSignIn.find((entry) => entry.name === name);
          return providerIds.map(
            (id) =>
              [
                id,
                {
                  authenticatorType: type,
                  ...(shown && (shown.provider ?? name) === id
                    ? { label: signInLabel(text, shown) }
                    : {}),
                },
              ] as const,
          );
        }),
      );
    },

    signIn(text) {
      const hidden = options.hiddenProviders();
      return options
        .running()
        .snapshot.publicSignIn.filter(
          ({ name, provider }) => !hidden.has(provider ?? name),
        )
        .map(({ name, type, provider, label, mode, inApp }) => ({
          name,
          type,
          ...(provider ? { provider } : {}),
          label: signInLabel(text, { name, type, label }),
          mode,
          ...(inApp ? { inApp } : {}),
        }));
    },
  };
}

function describeField(
  text: RequestText,
  declared: ConfigNamedEntryField,
  described: AuthenticatorSettingField | undefined,
  app: AuthenticatorBuildContext['app'],
): AuthenticatorFieldView {
  const placeholder =
    typeof described?.placeholder === 'function'
      ? described.placeholder(app)
      : described?.placeholder;
  const choices =
    described?.options ??
    declared.enum?.filter((value) => typeof value === 'string');
  return {
    path: declared.path,
    type: described?.type ?? scalarType(declared.type),
    label: described ? text(described.label) : declared.path,
    ...(described?.description
      ? { description: text(described.description) }
      : declared.description
        ? { description: declared.description }
        : {}),
    required: described?.required ?? declared.required ?? false,
    secret: declared.secret ?? false,
    ...(declared.default === undefined ? {} : { default: declared.default }),
    ...(placeholder ? { placeholder } : {}),
    ...(described?.advanced ? { advanced: true } : {}),
    ...(choices?.length
      ? {
          options: choices.map((option) =>
            typeof option === 'string'
              ? { value: option, label: option }
              : { value: option.value, label: text(option.label) },
          ),
        }
      : {}),
  };
}

function scalarType(
  type: ConfigNamedEntryField['type'],
): AuthenticatorFieldView['type'] {
  return type === 'number' || type === 'boolean' || type === 'array'
    ? type
    : 'string';
}

/** Where an entry is defined; a value saved over a deployed entry does not change that. */
function sourceOf(
  item: AppConfigItem | undefined,
): AuthenticatorView['source'] {
  if (item?.source === 'env') return 'env';
  if (item?.baseSource)
    return item.baseSource.source === 'defaults' ? 'code' : 'file';
  return item?.source === 'store'
    ? 'store'
    : item?.source === 'deployment'
      ? 'file'
      : 'code';
}

function hasValue(value: unknown): boolean {
  return value !== undefined && value !== null && value !== '';
}

/** Not set, `null` and an empty text name the same account. */
function identityValue(value: unknown): unknown {
  return hasValue(value) ? value : undefined;
}

function setAt(
  target: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  const keys = path.split('.');
  const last = keys.pop()!;
  let level = target;
  for (const key of keys) {
    level[key] ??= {};
    level = level[key] as Record<string, unknown>;
  }
  level[last] = value;
}

function removeAt(target: Record<string, unknown>, path: string): void {
  const keys = path.split('.');
  const last = keys.pop()!;
  const parent = keys.length ? valueAt(target, keys.join('.')) : target;
  if (typeof parent === 'object' && parent !== null)
    Reflect.deleteProperty(parent, last);
}
