/**
 * The meaning a tag carries. Each tone draws from the application's theme variables, the same quiet status colours as
 * the template's `StatusBadge`, so a state reads alike on every page and follows the theme and dark mode.
 */
export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** Classes for an outline `Badge` in each tone; every class is spelled in full for the Tailwind build. */
export const TONE_CLASS: Readonly<Record<Tone, string>> = {
  neutral: 'border-border bg-muted text-muted-foreground',
  info: 'border-primary/15 bg-primary/8 text-primary',
  success:
    'border-(--status-success)/20 bg-(--status-success-background) text-(--status-success)',
  warning:
    'border-(--status-warning)/20 bg-(--status-warning-background) text-(--status-warning)',
  danger:
    'border-destructive/20 bg-destructive/10 text-destructive dark:bg-destructive/20',
};
