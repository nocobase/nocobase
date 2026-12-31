export interface AuthenticationActionError {
  /** A message for the person, in their language. */
  readonly message: string;
  /**
   * The server's error code, such as `INVALID_EMAIL_OR_PASSWORD` or `ACCOUNT_DISABLED`; `RATE_LIMITED` or
   * `NETWORK_ERROR` when the server gave none. Absent when nothing identifies the failure.
   */
  readonly code?: string;
  /** Set on `EMAIL_NOT_VERIFIED` when the refused sign-in sent the verification email. */
  readonly verificationEmailSent?: true;
}

export interface AuthenticationActionState<Input> {
  readonly error?: AuthenticationActionError;
  readonly isPending: boolean;
  readonly submit: (input: Input) => Promise<void>;
}

export interface PasswordLoginInput {
  readonly identifier: string;
  readonly password: string;
}

export interface PasswordLoginActionState extends AuthenticationActionState<PasswordLoginInput> {
  /**
   * Set while the last sign-in was refused until the email address is verified and the verification email was sent.
   * `error` then says so, or why sending it again failed.
   */
  readonly emailVerification?: {
    /** Whether `error` is only the instruction to check the inbox, rather than a failure. */
    readonly isSent: boolean;
    readonly isPending: boolean;
    /** Sends the email again, for the identifier and password last submitted. */
    readonly resend: () => Promise<void>;
  };
}

export interface VerificationEmailInput {
  readonly email: string;
}

export interface VerificationEmailActionState extends AuthenticationActionState<VerificationEmailInput> {
  readonly isSuccess: boolean;
}

export interface PasswordRegistrationInput {
  readonly email: string;
  readonly name: string;
  readonly password: string;
  readonly username: string;
}

export interface PasswordRegistrationActionState extends AuthenticationActionState<PasswordRegistrationInput> {
  /** The request was accepted and the session refreshed; this does not confirm account creation or email delivery. */
  readonly isSuccess: boolean;
}

export interface PasswordResetRequestInput {
  readonly email: string;
}

export interface PasswordResetInput {
  readonly password: string;
  readonly token: string;
}

export interface PasswordResetRequestActionState extends AuthenticationActionState<PasswordResetRequestInput> {
  readonly isSuccess: boolean;
}

export interface PasswordResetActionState extends AuthenticationActionState<PasswordResetInput> {
  readonly isSuccess: boolean;
}
