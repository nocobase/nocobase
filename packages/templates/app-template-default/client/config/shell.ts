import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

/** Where the System settings entry is: the bottom of the sidebar, the header beside the account menu, or nowhere. */
export type SystemSettingsEntry = 'sidebar' | 'header' | 'none';

export interface SystemSettingsConfig {
  readonly entry: SystemSettingsEntry;
  /** `false` removes the `/settings` pages altogether; `entry: none` only hides the entry. */
  readonly enabled: boolean;
}

/** The sidebar's footer text in place of the NocoBase slogan; `href` makes the title a link. */
export interface SidebarFooterText {
  readonly title: string;
  readonly subtitle?: string;
  readonly href?: string;
}

/**
 * The sidebar's footer: two compact lines with the NocoBase brand, edition badge (`CE` / `Pro` / `EE`) and template
 * version (`default`), one line with the brand and edition badge (`compact`), none (`false`), or the application's own
 * text. Every page, settings included, renders the configured footer without changing shape.
 */
export type SidebarFooterConfig =
  'default' | 'compact' | false | SidebarFooterText;

export const systemSettings: AppConfigFactory<SystemSettingsConfig> =
  defineAppConfig((_runtime) => ({ entry: 'sidebar', enabled: true }));

/**
 * The sidebar's container, shadcn's `<Sidebar variant>`: against the page's edge (`sidebar`), a floating card
 * (`floating`), or set into the sidebar's ground with the page as a raised card beside it (`inset`).
 */
export type SidebarVariant = 'sidebar' | 'floating' | 'inset';

export interface LayoutConfig {
  readonly sidebarFooter: SidebarFooterConfig;
  readonly sidebarVariant: SidebarVariant;
}

export const layout: AppConfigFactory<LayoutConfig> = defineAppConfig(
  (_runtime) => ({
    sidebarFooter: 'default',
    sidebarVariant: 'sidebar',
  }),
);
