/**
 * The username rules of Better Auth's `username()` plugin with its default options, which the server checks on every
 * account it creates or renames: 3 to 30 characters, only letters, digits, underscores and periods. An application
 * that configures other rules still has the server's `INVALID_USERNAME` refusal shown under the field.
 */
const USERNAME_CHARACTERS = /^[a-zA-Z0-9_.]+$/u;
const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 30;

/** The translation keys of the username rule and of each way a username can break it. */
export const USERNAME_MESSAGES = {
  rule: 'management.usernameHint',
  characters: 'management.errors.usernameCharacters',
  length: 'management.errors.usernameLength',
  invalid: 'management.errors.invalidUsername',
} as const;

/**
 * Which rule a trimmed, non-empty username breaks: its characters first, since a name such as `张三` is also too short
 * but changing its characters is what fixes it, then its length.
 */
export function usernameProblem(
  username: string,
): 'characters' | 'length' | undefined {
  if (!USERNAME_CHARACTERS.test(username)) return 'characters';
  if (
    username.length < USERNAME_MIN_LENGTH ||
    username.length > USERNAME_MAX_LENGTH
  )
    return 'length';
  return undefined;
}
