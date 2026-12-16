import type { Capability } from './capabilities.js';

/**
 * The commercial editions' capabilities, listed after the open-source ones. Default has none; a commercial template
 * replaces this file with its plugins' cards, taking each card's `edition` from the plugin's `nocobase.edition`.
 */
export const EDITION_CAPABILITIES: readonly Capability[] = [];
