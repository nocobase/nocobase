export const ACTION_KEY_PATTERN: string =
  '^[a-zA-Z][\\w-]*(\\.[a-zA-Z][\\w-]*)+$';

export interface ActionOption {
  readonly key: string;
  readonly label: Readonly<Record<string, string>>;
  readonly nodes: readonly ('approve' | 'handle')[];
}

export interface ExtensionInput {
  readonly key: string;
  readonly input: Readonly<Record<string, unknown>>;
  readonly taskId?: string | undefined;
  readonly revision?: number | undefined;
}

export interface AvailableAction {
  readonly key: string;
  readonly taskId?: string;
  readonly choices?: readonly {
    readonly id: string;
    readonly text?: string;
    readonly userId?: string;
  }[];
}
