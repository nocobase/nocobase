/**
 * - `invited`: a shareable link was generated. Domain-authorized original inviters receive it regardless of
 *   email delivery. Accepting the link does not verify ownership of the email address.
 * - `existingUser`: the address already has an account and nothing was sent;
 *   the caller decides what that account gets.
 */
export type UserInvitationResult =
  | {
      readonly email: string;
      readonly outcome: 'invited';
      readonly invitationId: string;
      readonly emailSent: boolean;
      readonly inviteUrl?: string;
    }
  | {
      readonly email: string;
      readonly outcome: 'existingUser';
      readonly userId: string;
    };

/** What the accept page shows to whoever holds the link. */
export interface PublicUserInvitation {
  readonly email: string;
  readonly inviterName: string;
  readonly summary: readonly string[];
  readonly expiresAt: string;
  /** The invitation's language, which the page opens in; null for invitations created before it was kept. */
  readonly locale: string | null;
  /** The password lengths a new account accepts, when the account service reports them. */
  readonly passwordPolicy?: {
    readonly minLength: number;
    readonly maxLength: number;
  };
}

export interface AcceptUserInvitationInput {
  readonly token: string;
  readonly name: string;
  /** Optional sign-in name for a new account; ignored for an existing account. */
  readonly username?: string;
  readonly password: string;
  /**
   * The language the page was showing, kept as a new account's language. An unsupported or missing value falls back
   * to the invitation's language. Ignored for an existing account.
   */
  readonly locale?: string;
}
