import astro from 'eslint-plugin-astro';

// Keep Astro's template-specific rules alongside Oxlint's script checks.
export default [
  { ignores: ['.astro/**', 'dist/**', 'docs/**'] },
  ...astro.configs.recommended,
];
