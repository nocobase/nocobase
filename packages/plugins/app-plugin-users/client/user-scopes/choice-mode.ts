import { createContext, type Context } from 'react';

/** Picker-wide preference inherited by built-in and contributed choice fields. */
export const AlwaysMultipleContext: Context<boolean> = createContext(false);
