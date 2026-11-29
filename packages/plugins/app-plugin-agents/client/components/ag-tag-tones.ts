export type Tone =
  'grey' | 'blue' | 'violet' | 'amber' | 'green' | 'slate' | 'red';

/**
 * The tag colours, taken from the application's theme so a state reads alike on every page and follows a custom
 * theme: success and warning come from its `--status-*` variables, failure from `--destructive`, an accent from
 * `--primary`, and a neutral tag from `--muted`. Fallbacks keep a host theme without the status variables readable.
 * Every class is spelled in full for the Tailwind build.
 */
export const TONE_CLASS: Readonly<Record<Tone, string>> = {
  grey: 'bg-muted text-muted-foreground',
  slate: 'bg-secondary text-secondary-foreground',
  blue: 'bg-primary/10 text-primary dark:bg-primary/20',
  violet: 'bg-primary/10 text-primary dark:bg-primary/20',
  amber:
    'bg-[var(--status-warning-background,var(--muted))] text-[var(--status-warning,var(--foreground))]',
  green:
    'bg-[var(--status-success-background,var(--muted))] text-[var(--status-success,var(--foreground))]',
  red: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
};
