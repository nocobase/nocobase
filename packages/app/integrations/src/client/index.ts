/**
 * What a plugin registers its integrations' settings forms, tabs and cards through on the client. The tokens are bound
 * by `@nocobase/app-plugin-integrations`: an application without that plugin has none of them, so a plugin checks
 * `container.has(integrationFormsToken)` and registers nothing otherwise. What the page draws its own way reaches the
 * plugin's components as `ui`, so a plugin needs no import of the Integrations plugin.
 */
export * from './registry.js';
export * from './ui.js';
export * from './views.js';
