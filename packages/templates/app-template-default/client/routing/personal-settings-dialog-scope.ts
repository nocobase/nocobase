import { createContext } from 'react';

/** Whether a personal settings page renders inside the personal settings dialog, whose own menu is always in view. */
export const PersonalSettingsDialogScope = createContext(false);
