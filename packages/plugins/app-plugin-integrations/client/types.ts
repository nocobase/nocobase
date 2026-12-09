/** A connection as the settings API answers it. Secrets are never answered: `secretsSet` names the fields that hold one. */
export interface ConnectionView {
  readonly id: string;
  readonly integration: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly settings: Readonly<Record<string, unknown>>;
  readonly identity: Readonly<Record<string, unknown>> | null;
  /** What it is switched on for, of what its integration declares, such as `issues` or `code`. */
  readonly capabilities: readonly string[];
  /** What the last test found of each capability; null before a test checked them. */
  readonly capabilityChecks: Readonly<
    Record<string, ConnectionCapabilityCheckView>
  > | null;
  readonly state: 'off' | 'ok' | 'error';
  readonly lastError: string | null;
  readonly checkedAt: string | null;
  readonly failures: number;
  readonly pausedUntil: string | null;
  readonly secretsSet: readonly string[];
  readonly integrationRegistered: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** What a test found of one capability: `missing` names the permissions the credentials lack. */
export interface ConnectionCapabilityCheckView {
  readonly state: 'ok' | 'missing' | 'unverified';
  readonly missing?: readonly string[];
}

/** Something an integration's connection can be switched on for, and whether a new one is. */
export interface ConnectionCapabilityView {
  readonly id: string;
  readonly default: boolean;
}

export interface ConnectionRunView {
  readonly id: string;
  readonly kind: string;
  readonly state: 'running' | 'succeeded' | 'failed' | 'skipped';
  readonly startedAt: string;
  readonly finishedAt: string | null;
  readonly error: string | null;
  readonly counts: Readonly<Record<string, number>> | null;
}

export interface IntegrationView {
  readonly id: string;
  readonly secretFields: readonly string[];
  readonly capabilities: readonly ConnectionCapabilityView[];
  readonly webhook: boolean;
  readonly longLived: boolean;
}
