import { createContext } from 'react';

/**
 * Set by `SessionPreparation` around the signed-in region. The layouts place `NetworkStatusBar` in their own flow,
 * below the header, and outside this region (guest pages) it renders nothing.
 */
export const NetworkStatusRegion = createContext(false);
