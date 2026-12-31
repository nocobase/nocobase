// Development and the build share the pinned shell entry. Published code uses the lightweight bundle.
// Keep runtime exports aligned with just-bash.d.ts and scripts/bundle-just-bash.mjs.
export {
  Bash,
  createCommandContext,
  defineCommand,
  getCommandNames,
  InMemoryFs,
} from 'just-bash';
