import { mailLogCode, mailLogError } from '../logging.js';
import { logMailFailure, errorRecord } from '../connection-diagnostics.js';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  type MailAccount,
  type MailAccountView,
  type MailAuthorizationStartResult,
  type MailCompleteAuthorizationInput,
  type MailConnectAccountInput,
  type MailOperationContext,
  type MailProviderConfig,
  type MailSignature,
  type MailStartAuthorizationInput,
} from '../../shared/mail.js';
import {
  type MailCredentialVault,
  type MailProviderContext,
  type MailProviderRegistry,
} from '../contracts/provider.js';
import { type MailService } from '../contracts/service.js';
import { toMailAccountView } from '../views.js';
import { type MailServiceDependencies } from './dependencies.js';
import { mailServersChanged } from '../adapters/imap-smtp/config.js';
import {
  mailFailedPrecondition,
  MailError,
  MailProviderRequestError,
} from './errors.js';
import { hashState, normalizeAddress, normalizeMailSyncDate } from './input.js';
import { mailSyncDateMonthsAgo } from '../../shared/mail-sync-date.js';
import {
  hashMailOAuthBrowserBinding,
  MAIL_AUTHORIZATION_STATE_TTL_SECONDS,
} from '../oauth-browser-binding.js';

export class MailAuthorizationService {
  public constructor(
    private readonly dependencies: MailServiceDependencies<
      | 'consumeAuthorizationTransaction'
      | 'createAuthorizationTransaction'
      | 'findAccountByProviderIdentity'
      | 'listIdentities'
      | 'listSignatures'
      | 'saveAuthorizedAccount',
      | 'withProviderLock'
      | 'registry'
      | 'resolveProviderConfig'
      | 'credentials'
      | 'providerContext'
      | 'outbox'
      | 'logger'
    >,
    private readonly sync: Pick<MailService, 'startSync'>,
    private readonly defaultAutomaticSyncIntervalMinutes: () => number,
  ) {}

  public async connectAccount(
    context: MailOperationContext,
    input: MailConnectAccountInput,
  ): Promise<MailAccountView> {
    const initialSyncReceivedAfter = normalizeMailSyncDate(
      input.initialSyncReceivedAfter,
    );
    const { registry, resolveProviderConfig, providerContext } =
      this.authorizationDependencies();
    const definition = registry.definition(input.provider.type);
    if (!definition?.connection) {
      throw new Error('Mail Provider credential connection is not available.');
    }
    const config = resolveProviderConfig(input.provider);
    definition.validateConfig?.(config);
    const result = await definition.connection.connect(
      providerContext,
      config,
      {
        address: input.address,
        displayName: input.displayName,
        username: input.username?.trim() || input.address.trim(),
        password: input.password,
        signal: context.signal,
      },
    );
    if (!result.ok) {
      // A refused sign-in while connecting means the caller's credentials are wrong; there is no account to
      // reauthorize yet, so it is not the reauthorization answer an existing account gets.
      if (result.error.category === 'authentication' && !result.error.retryable)
        throw new MailError({
          status: 'INVALID_ARGUMENT',
          reason: 'MAIL_ACCOUNT_CREDENTIALS_INVALID',
          message: 'The mail Provider rejected the account credentials.',
          field: 'password',
          cause: new MailProviderRequestError(result.error),
        });
      throw new MailProviderRequestError(result.error);
    }
    return this.persistAuthorizedAccount(
      context.actorId,
      input.provider,
      result.value,
      initialSyncReceivedAfter,
      input.syncFolderIds ?? undefined,
      config,
    );
  }

  public async startAuthorization(
    context: MailOperationContext,
    input: MailStartAuthorizationInput,
  ): Promise<MailAuthorizationStartResult> {
    const initialSyncReceivedAfter = normalizeMailSyncDate(
      input.initialSyncReceivedAfter,
    );
    const { registry, resolveProviderConfig, credentials, providerContext } =
      this.authorizationDependencies();
    const definition = registry.definition(input.provider.type);
    if (!definition?.authorization) {
      throw new Error('Mail Provider authorization is not available.');
    }
    if (!input.browserBinding) {
      throw new Error('Mail authorization requires a browser binding.');
    }
    const config = resolveProviderConfig(input.provider);
    definition.validateConfig?.(config);
    const state = randomBytes(32).toString('base64url');
    const codeVerifier = randomBytes(64).toString('base64url');
    const codeChallenge = createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');
    const expiresAt = new Date(
      Date.now() + MAIL_AUTHORIZATION_STATE_TTL_SECONDS * 1_000,
    ).toISOString();
    const verifierCredentialReference = await credentials.put(
      { codeVerifier },
      { purpose: 'authorization', expiresAt },
    );
    try {
      const result = await definition.authorization.start(
        providerContext,
        config,
        {
          redirectUri: input.redirectUri,
          state,
          codeChallenge,
          scopes: input.scopes,
        },
      );
      if (!result.ok) throw new MailProviderRequestError(result.error);
      await this.dependencies.store.createAuthorizationTransaction({
        stateHash: hashState(state),
        userId: context.actorId,
        provider: input.provider,
        redirectUri: input.redirectUri,
        verifierCredentialReference,
        scopes: input.scopes ?? [],
        initialSyncReceivedAfter,
        ...(input.syncFolderIds ? { syncFolderIds: input.syncFolderIds } : {}),
        browserBindingHash: hashMailOAuthBrowserBinding(input.browserBinding),
        expiresAt,
      });
      return { ...result.value, state, expiresAt };
    } catch (error) {
      await credentials.delete(verifierCredentialReference);
      throw error;
    }
  }

  public async completeAuthorization(
    input: MailCompleteAuthorizationInput,
  ): Promise<MailAccountView> {
    const { registry, resolveProviderConfig, credentials, providerContext } =
      this.authorizationDependencies();
    const transaction =
      await this.dependencies.store.consumeAuthorizationTransaction(
        hashState(input.state),
        new Date().toISOString(),
        {
          browserBinding: input.browserBinding,
          ...(input.sessionUserId !== undefined
            ? { sessionUserId: input.sessionUserId }
            : {}),
        },
      );
    if (!transaction) {
      throw new Error('Mail authorization state is invalid or expired.');
    }
    const startedAt = Date.now();
    const secrets = [
      input.code ?? '',
      input.state,
      input.browserBinding,
      transaction.verifierCredentialReference,
    ];
    let stage: 'auth' | 'sync' = 'auth';
    try {
      if (input.error || !input.code) {
        throw new Error('Mail authorization was denied by the Provider.');
      }
      const definition = registry.definition(transaction.provider.type);
      if (!definition?.authorization) {
        throw new Error('Mail Provider authorization is not available.');
      }
      const config = resolveProviderConfig(transaction.provider);
      const clientSecret: unknown = Reflect.get(config, 'clientSecret');
      if (typeof clientSecret === 'string') secrets.push(clientSecret);
      const verifier = await credentials.get<{
        readonly codeVerifier: string;
      }>(transaction.verifierCredentialReference);
      secrets.push(verifier.codeVerifier);
      const result = await definition.authorization.complete(
        providerContext,
        config,
        {
          redirectUri: transaction.redirectUri,
          state: input.state,
          code: input.code,
          codeVerifier: verifier.codeVerifier,
          scopes: transaction.scopes,
        },
      );
      if (!result.ok) throw new MailProviderRequestError(result.error);
      secrets.push(result.value.credentialReference);
      stage = 'sync';
      return await this.persistAuthorizedAccount(
        transaction.userId,
        transaction.provider,
        result.value,
        normalizeMailSyncDate(
          transaction.initialSyncReceivedAfter ??
            `${mailSyncDateMonthsAgo(1)}T00:00:00Z`,
        ),
        transaction.syncFolderIds,
      );
    } catch (error) {
      const underlyingCode = errorRecord(error).code;
      const classified =
        error instanceof MailProviderRequestError
          ? error
          : {
              code:
                input.error || !input.code
                  ? 'MAIL_AUTHORIZATION_DENIED'
                  : typeof underlyingCode === 'string'
                    ? underlyingCode
                    : 'MAIL_AUTHORIZATION_RUNTIME_FAILED',
              category:
                input.error || !input.code
                  ? ('authentication' as const)
                  : ('unknown' as const),
              retryable: false,
              message: 'Mail authorization failed.',
            };
      logMailFailure(
        {
          ...mailLogError(error, secrets),
          code: mailLogCode(classified.code, secrets),
        },
        {
          category: classified.category,
          retryable: classified.retryable,
          code: mailLogCode(classified.code, secrets),
          message: 'Mail authorization failed.',
        },
        {
          secrets,
          oauthError:
            typeof input.error === 'string' &&
            /^[a-z][a-z0-9_]{1,63}$/u.test(input.error)
              ? input.error
              : undefined,
          logger: this.dependencies.logger,
          event: 'mail.account.authorize_failed',
          provider: transaction.provider.type,
          protocol: 'https',
          stage,
          startedAt,
        },
      );
      throw error;
    } finally {
      await credentials.delete(transaction.verifierCredentialReference);
    }
  }

  private authorizationDependencies(): {
    readonly registry: MailProviderRegistry;
    readonly providerContext: MailProviderContext;
    readonly credentials: MailCredentialVault;
    readonly resolveProviderConfig: (
      provider: import('../../shared/mail.js').MailProviderIdentity,
    ) => MailProviderConfig;
  } {
    const { registry, providerContext, credentials, resolveProviderConfig } =
      this.dependencies;
    if (
      !registry ||
      !providerContext ||
      !credentials ||
      !resolveProviderConfig
    ) {
      throw new Error('Mail authorization runtime is not configured.');
    }
    return { registry, providerContext, credentials, resolveProviderConfig };
  }

  private async persistAuthorizedAccount(
    userId: string,
    provider: import('../../shared/mail.js').MailProviderIdentity,
    authorized: import('../contracts/provider.js').MailAuthorizedAccount,
    initialSyncReceivedAfter: string,
    syncFolderIds: readonly string[] | undefined,
    verified?: MailProviderConfig,
  ): Promise<MailAccountView> {
    const { credentials } = this.authorizationDependencies();
    let account: MailAccount;
    let isNewAccount: boolean | undefined;
    let previousCredentialReference: string | undefined;
    try {
      const existing =
        await this.dependencies.store.findAccountByProviderIdentity(
          provider,
          authorized.address,
          authorized.authorizationSubject,
        );
      if (existing && existing.userId !== userId) {
        throw new Error('Mail account is already connected to another user.');
      }
      if (existing?.status === 'removing')
        throw new Error('Mail account is being removed.');
      isNewAccount = existing === undefined;
      // Reconnecting keeps the saved folder selection.
      const selection = existing ? existing.syncFolderIds : syncFolderIds;
      account = {
        id: existing?.id ?? randomUUID(),
        userId,
        provider,
        address: normalizeAddress(authorized.address),
        displayName: authorized.displayName,
        credentialReference: authorized.credentialReference,
        authorizationSubject: authorized.authorizationSubject,
        scopes: authorized.scopes,
        status: 'active',
        initialSyncReceivedAfter: existing
          ? (existing.initialSyncReceivedAfter ?? initialSyncReceivedAfter)
          : initialSyncReceivedAfter,
        automaticSyncIntervalMinutes:
          existing?.automaticSyncIntervalMinutes ??
          this.defaultAutomaticSyncIntervalMinutes(),
        ...(selection ? { syncFolderIds: selection } : {}),
      };
      const previousIdentities = existing
        ? await this.dependencies.store.listIdentities(existing.id)
        : [];
      const previousByAddress = new Map(
        previousIdentities.map((identity) => [
          identity.address.toLowerCase(),
          identity,
        ]),
      );
      const authorizedIdentities = authorized.identities ?? [
        {
          address: account.address,
          displayName: account.displayName,
          isPrimary: true,
          canSend: true,
        },
      ];
      const identities = authorizedIdentities.map((item) => {
        const previous = previousByAddress.get(item.address.toLowerCase());
        return {
          id: previous?.id ?? randomUUID(),
          accountId: account.id,
          address: normalizeAddress(item.address),
          displayName: item.displayName,
          isPrimary: item.isPrimary,
          canSend: item.canSend,
        };
      });
      const signatures: MailSignature[] = [];
      const providerSignature =
        authorizedIdentities.find(
          (item) =>
            item.isPrimary && (item.signatureText || item.signatureHtml),
        ) ??
        authorizedIdentities.find(
          (item) => item.signatureText || item.signatureHtml,
        );
      const existingSignatures = existing
        ? await this.dependencies.store.listSignatures(account.id)
        : [];
      if (providerSignature && existingSignatures.length === 0) {
        const now = new Date().toISOString();
        signatures.push({
          id: randomUUID(),
          accountId: account.id,
          name: 'Provider signature',
          text: providerSignature.signatureText ?? '',
          html: providerSignature.signatureHtml,
          isDefault: false,
          createdAt: now,
          updatedAt: now,
        });
      }
      const save = async () => {
        const current =
          this.authorizationDependencies().resolveProviderConfig(provider);
        if (
          verified?.type === 'imap-smtp' &&
          mailServersChanged(verified, current)
        )
          throw mailFailedPrecondition(
            'MAIL_PROVIDER_CHANGED',
            'The mail server settings changed. Connect the account again.',
          );
        await this.dependencies.store.saveAuthorizedAccount(
          account,
          identities,
          signatures,
          existing !== undefined,
        );
      };
      if (this.dependencies.withProviderLock)
        await this.dependencies.withProviderLock(provider.name, save);
      else await save();
      previousCredentialReference = existing?.credentialReference;
    } catch (error) {
      await credentials.delete(authorized.credentialReference);
      throw error;
    }
    if (
      previousCredentialReference &&
      previousCredentialReference !== authorized.credentialReference
    ) {
      await credentials.delete(previousCredentialReference);
    }
    this.dependencies.outbox.accountChanged?.(account);
    if (isNewAccount) {
      await this.sync.startSync({ actorId: userId }, { accountId: account.id });
    }
    return toMailAccountView(account);
  }
}
