/** The authenticators as the settings page and the sign-in page read them. Texts are in the request's language. */

export interface AuthenticatorReferenceView {
  /** Where the setting that names the authenticator is, such as `notification.channels`. */
  readonly section: string;
  readonly name: string;
  readonly label: string;
}

export interface AuthenticatorView {
  readonly name: string;
  readonly type: string;
  readonly typeLabel: string;
  readonly enabled: boolean;
  /** What the running application does with it: `error` when it is left out. */
  readonly status: 'active' | 'disabled' | 'error';
  /** Why it is left out, without any secret. */
  readonly diagnostic: string | null;
  /** Where it is defined; `store` when it was added at runtime. */
  readonly source: 'env' | 'store' | 'file' | 'code';
  readonly deletable: boolean;
  /** Whether saved values cover the ones the deployment gives. */
  readonly restorable: boolean;
  readonly values: Readonly<Record<string, unknown>>;
  /** Whether each secret is set, by field path; never its value. */
  readonly secrets: Readonly<Record<string, boolean>>;
  readonly readonlyFields: readonly string[];
  /** Values to register with the identity provider. */
  readonly callbackHints: readonly {
    readonly label: string;
    readonly value: string;
  }[];
  readonly linkedAccountCount: number;
  readonly usedBy: readonly AuthenticatorReferenceView[];
  readonly testable: boolean;
}

export interface AuthenticatorFieldView {
  readonly path: string;
  readonly type: 'string' | 'number' | 'boolean' | 'array';
  readonly label: string;
  readonly description?: string;
  readonly required: boolean;
  readonly secret: boolean;
  readonly default?: unknown;
  readonly placeholder?: string;
  /** Whether the form keeps it under a collapsed "Advanced settings". */
  readonly advanced?: boolean;
  readonly options?: readonly {
    readonly value: string;
    readonly label: string;
  }[];
}

export interface AuthenticatorTypeView {
  readonly type: string;
  readonly label: string;
  readonly multiple: boolean;
  /** Whether an authenticator of this type can be added now. */
  readonly addable: boolean;
  readonly testable: boolean;
  readonly identityFields: readonly string[];
  readonly fields: readonly AuthenticatorFieldView[];
}

export interface AuthenticatorListMeta {
  readonly total: number;
  readonly authenticatorTypes: readonly AuthenticatorTypeView[];
  readonly configuration: {
    readonly revision: string;
    readonly storeEnabled: boolean;
    readonly canConfigure: boolean;
  };
}

export interface AuthenticatorCreateInput {
  readonly revision: string;
  readonly name: string;
  readonly type: string;
  readonly enabled?: boolean;
  readonly values?: Readonly<Record<string, unknown>>;
}

export interface AuthenticatorUpdateInput {
  readonly revision: string;
  readonly enabled?: boolean;
  /** Only the fields to change: `null` removes the saved value, and an empty secret keeps the saved one. */
  readonly values?: Readonly<Record<string, unknown>>;
  /** Removes every saved value, back to what the deployment defines. */
  readonly restore?: boolean;
  readonly confirmIdentityChange?: boolean;
}

export interface AuthenticatorTestInput {
  readonly type?: string;
  readonly values?: Readonly<Record<string, unknown>>;
}

export interface AuthenticatorChange {
  readonly takesEffect: 'now' | 'shadowed';
  readonly hint?: string;
  /** The configuration paths an environment variable keeps as they were. */
  readonly shadowed: readonly string[];
  /** The authenticator's state after the change; `null` once it is deleted. */
  readonly status: AuthenticatorView['status'] | null;
}

export type AuthenticatorTestOutcome =
  | { readonly ok: true; readonly message?: string }
  | { readonly ok: false; readonly code: string; readonly message: string };

/** An authenticator in use, as a signed-in person may read it. */
export interface ActiveAuthenticatorView {
  readonly name: string;
  readonly type: string;
  readonly label: string;
}

/** An entry of the sign-in page besides the password form, as anybody may read it. */
export interface SignInEntryView {
  readonly name: string;
  readonly type: string;
  /** What a sign-in names; the entry's name unless set. */
  readonly provider?: string;
  readonly label: string;
  readonly mode: 'form' | 'button';
  /** Public values for signing in without a click inside the provider's own app. */
  readonly inApp?: Readonly<Record<string, unknown>> & {
    readonly enabled: boolean;
  };
}
