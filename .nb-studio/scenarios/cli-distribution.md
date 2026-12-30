---
function: CLI packaging and distribution
---

```json
[
  {
    "key": "cli-distribution.retry-platform",
    "title": "A user corrects a mistyped platform or selects an available archive",
    "expected": "The original token retrieves the correct archive after a failed lookup or a mistyped platform that resolved to a universal archive."
  },
  {
    "key": "cli-distribution.installer-origin",
    "title": "An operator downloads a CLI installer through an HTTPS proxy",
    "expected": "The script uses the configured public origin or the proxy address and its response prohibits storage in shared caches."
  },
  {
    "key": "cli-distribution.preview-install",
    "title": "An operator previews installation from a configured distribution path",
    "expected": "The installer dry run prints the archive download URL under the application's configured distribution path."
  },
  {
    "key": "cli-distribution.build-package",
    "title": "A developer builds a distributable archive for an installed CLI package",
    "expected": "The product's distribution manifest lists the runnable archive under the package's command name with a matching SHA-256 checksum."
  },
  {
    "key": "cli-distribution.diagnose-missing-bin",
    "title": "A developer identifies why an installed package cannot be packaged as a CLI",
    "expected": "The build command names the selected package and reports that its package.json has no bin entry."
  },
  {
    "key": "cli-distribution.mount-manifest",
    "title": "A developer publishes only the CLI distribution manifest",
    "expected": "At the configured distribution path, an authorized caller can retrieve the manifest and receives 404 for the unmounted archive endpoints.",
    "permission": true
  },
  {
    "key": "cli-distribution.custom-path",
    "title": "An operator installs the CLI in a directory containing quotation marks",
    "expected": "The installation record opens as valid JSON and names the chosen directory and command link."
  }
]
```
