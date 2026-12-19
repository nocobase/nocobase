import { createContext, type Context } from 'react';

/**
 * Whether the reader may change settings on this page at all. When not, every row is read-only for the same reason,
 * told once at the top, so a row only names where its value comes from.
 */
export const SettingsPageEditableContext: Context<boolean> =
  createContext(true);
