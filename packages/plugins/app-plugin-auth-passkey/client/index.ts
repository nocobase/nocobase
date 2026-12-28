// The plugin's public client surface. The default export is the registration factory an application lists in its
// client/plugins.ts.
export { default } from './plugin.js';
export { addPasskey, signInWithPasskey, type Passkey } from './passkeys.js';
