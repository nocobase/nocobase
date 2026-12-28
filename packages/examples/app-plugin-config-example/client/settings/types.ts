import type { ExampleClientItem } from '../config.js';

export interface SettingsItemView {
  readonly path: string;
  readonly value: unknown;
  readonly source: string;
  readonly editable: boolean;
  readonly readonlyReason?: string;
  readonly shadowedBy?: string;
  readonly actions: readonly ('set' | 'reset')[];
}

export interface ProviderView {
  readonly name: string;
  readonly path: string;
  readonly variant?: string;
  readonly inDeployment: boolean;
  readonly stored: boolean;
  readonly protected: boolean;
  readonly editable: boolean;
  readonly readonlyReason?: string;
  readonly deletable: boolean;
  readonly endpoint?: string;
  readonly prefix?: string;
  readonly enabled?: boolean;
  readonly hasSecret: boolean;
}

export interface RuntimeSnapshotView {
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly timeoutMs: number;
  readonly defaultProvider?: string;
  readonly hasApiSecret: boolean;
  readonly activeProviders: readonly string[];
}

export interface SettingsPayload {
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly storeName: string;
  readonly canManage: boolean;
  readonly items: readonly SettingsItemView[];
  readonly providers: readonly ProviderView[];
  readonly runtime: RuntimeSnapshotView;
}

/** What a write answers: the settings after it, and when they take effect. */
export interface SettingsUpdate extends SettingsPayload {
  readonly takesEffect: string;
  readonly hint?: string;
}

export interface ExamplePreviewResponse {
  readonly query: string;
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly timeoutMs: number;
  readonly provider: string;
  readonly totalMatched: number;
  readonly items: readonly ExampleClientItem[];
}
