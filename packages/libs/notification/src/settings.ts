/** The kinds of input a setting is edited with. */
export type NotificationSettingInput =
  /** One line of text. */
  | 'text'
  /** A credential: never shown, left empty to keep the saved one. */
  | 'secret'
  /** A whole number, shown divided by `scale` when there is one. */
  | 'number'
  | 'switch'
  /** One of `options`. */
  | 'select'
  /** How many requests one person may make in a window, saved as `{ max, windowMs }`. */
  | 'rateLimit'
  /** Shown as text and never changed here, such as the job queue the deployment chooses. */
  | 'readonly';
