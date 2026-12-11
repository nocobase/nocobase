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
 * The sidebar's footer: the full NocoBase slogan with the template version (`default`), one line (`compact`), none
 * (`false`), or the application's own text. System settings pages show `default` as `compact`.
 */
export type SidebarFooterConfig =
  'default' | 'compact' | false | SidebarFooterText;

export const systemSettings: AppConfigFactory<SystemSettingsConfig> =
  defineAppConfig((_runtime) => ({ entry: 'sidebar', enabled: true }));

export const layout: AppConfigFactory<{
  readonly sidebarFooter: SidebarFooterConfig;
}> = defineAppConfig((_runtime) => ({ sidebarFooter: 'default' }));
