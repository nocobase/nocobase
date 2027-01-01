import {
  DIST_PRODUCT_PATTERN,
  distRoutes,
  HEADERS,
} from '@nocobase/agent-protocol';
import { npmLauncherScript } from '@nocobase/app-cli-client/install';
import {
  apiErrorResponse,
  cliRoute,
  describeRoute,
  type DescribeRouteOptions,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
const SAFE_SERVER = /^https?:\/\/[A-Za-z0-9.:[\]_-]+(?:\/[A-Za-z0-9._~/-]*)?$/u;
const SAFE_ENV_PREFIX = /^[A-Z][A-Z0-9_]{0,63}$/u;

/** Wraps arbitrary text in a POSIX single-quoted literal, stripping control characters. */
function shellSingleQuote(value: string): string {
  const clean = value.replaceAll(/[\r\n\0]/gu, ' ').trim();
  return `'${clean.replaceAll("'", "'\\''")}'`;
}
/** Trusted host-authored shell fragments; never derive these from requests or configuration. */
export interface InstallScriptExtensions {
  readonly intro?: string;
  readonly usage?: string;
  readonly command?: string;
  readonly name?: string;
  readonly prefix?: string;
  readonly variables?: string;
  readonly parseServer?: string;
  readonly parseRunner?: string;
  readonly parsePrefix?: string;
  readonly parseService?: string;
  readonly validate?: string;
  readonly defaultPrefix?: string;
  readonly credentials?: string;
  readonly pnpm?: string;
  readonly registered?: string;
  readonly resolveFailure?: string;
  readonly afterCli?: string;
  readonly next?: string;
  readonly productComment?: string;
  readonly npmInstallComment?: string;
}
export interface InstallScriptOptions {
  readonly cli: string;
  /** Distribution product served by `/resolve/:product/:target`; defaults to `cli`. */
  readonly product?: string;
  /** Optional display name written into `<prefix>/brand.json`. */
  readonly displayName?: string;
  /** Optional environment variable prefix (e.g. `ACME`) written into `<prefix>/brand.json`. */
  readonly envPrefix?: string;
  readonly server?: string;
  readonly distBase?: string;
  readonly extensions?: InstallScriptExtensions;
}
export function installScript(options: InstallScriptOptions): string {
  if (
    !DIST_PRODUCT_PATTERN.test(options.cli) ||
    options.cli === 'nocobase-runner'
  )
    throw new Error(`Not a CLI command name: ${options.cli}`);
  const product = options.product ?? options.cli;
  if (!DIST_PRODUCT_PATTERN.test(product) || product === 'nocobase-runner')
    throw new Error(`Not a CLI product name: ${product}`);
  const envPrefix =
    options.envPrefix && SAFE_ENV_PREFIX.test(options.envPrefix)
      ? options.envPrefix
      : '';
  const displayName = options.displayName?.trim() ?? '';
  const server = options.server ?? '';
  const fallback = SAFE_SERVER.test(server) ? server.replace(/\/+$/u, '') : '';
  const extensions = { ...DEFAULT_EXTENSIONS, ...options.extensions };
  const routes = distRoutes(options.distBase);
  const values: Readonly<Record<string, string>> = {
    CLI: options.cli,
    CLI_PRODUCT: product,
    CLI_DISPLAY_NAME: shellSingleQuote(displayName),
    CLI_ENV_PREFIX: shellSingleQuote(envPrefix),
    DEFAULT_SERVER: fallback,
    DIST_INSTALL_SCRIPT: routes.installScript,
    DIST_RESOLVE: routes.resolve
      .replace(':product', () => '$product')
      .replace(':target', () => '$target'),
  };
  // Values go in through functions, in one pass: a replacement string would interpret `$'` and `$&`, and a later pass
  // would read a marker inside a value, either of which could end the shell quoting.
  return INSTALL_SCRIPT_TEMPLATE.replace(
    /@([A-Za-z]+)@/gu,
    (marker, key: string) =>
      Object.hasOwn(extensions, key)
        ? (extensions[key as keyof InstallScriptExtensions] ?? '')
        : marker,
  ).replace(/@([A-Z_]+)@/gu, (marker, key: string) =>
    Object.hasOwn(values, key) ? values[key] : marker,
  );
}
export interface InstallRoutesOptions {
  readonly cli: () => string;
  readonly product?: () => string | undefined;
  readonly displayName?: () => string | undefined;
  readonly envPrefix?: () => string | undefined;
  readonly distBase?: string;
  readonly publicOrigin?: () => string | undefined;
  readonly publicBasePath?: string;
  readonly extensions?: InstallScriptExtensions;
  readonly openapi?: DescribeRouteOptions;
}
export function requestedServer(
  context: Context,
  options: Pick<
    InstallRoutesOptions,
    'publicOrigin' | 'publicBasePath' | 'distBase'
  > = {},
): string {
  const url = new URL(context.req.url);
  const configured = options.publicOrigin?.();
  let origin: string;
  if (configured) origin = configured.replace(/\/+$/u, '');
  else {
    const proto = context.req
      .header('x-forwarded-proto')
      ?.split(',')[0]
      ?.trim();
    const host =
      context.req.header('x-forwarded-host')?.split(',')[0]?.trim() ??
      context.req.header('host') ??
      url.host;
    const protocol =
      proto === 'https' || proto === 'http'
        ? proto
        : url.protocol.replace(/:$/u, '');
    origin = `${protocol}://${host}`;
  }
  const installPath = distRoutes(options.distBase).installScript;
  const base =
    options.publicBasePath !== undefined
      ? options.publicBasePath.replace(/\/+$/u, '')
      : url.pathname.endsWith(installPath)
        ? url.pathname.slice(0, -installPath.length)
        : '';
  return `${origin}${base}`;
}

const DEFAULT_EXTENSIONS: Required<InstallScriptExtensions> = {
  intro: `# Installs the @CLI@ CLI this application serves.
#   curl -fsSL <server>@DIST_INSTALL_SCRIPT@ | sh -s -- --token <download token> [options]
`,
  usage: `Usage: install.sh --token <token> [--server <url>] [options]

  --token <token>         A download token for the CLI
  --server <url>          The application (defaults to the script's application)
  --prefix <dir>          Where to install @CLI@ (default: ~/.local/share/@CLI@, or NOCOBASE_CLI_INSTALL_DIR)
  --bin-dir <dir>         Where to link the command (default: ~/.local/bin, or NOCOBASE_CLI_BIN_DIR)
  --dry-run               Print what would be done, and change nothing`,
  command: ``,
  name: ``,
  prefix: ``,
  variables: ``,
  parseServer: `    --server) require_value "$@"; server="\${2:-}"; shift 2 ;;`,
  parseRunner: ``,
  parsePrefix: ``,
  parseService: ``,
  validate: ``,
  defaultPrefix: ``,
  credentials: `header="${HEADERS.downloadToken}"
`,
  pnpm: ``,
  registered: ``,
  resolveFailure: `  if [ "$status" = 401 ] && [ -x "$dir/current/bin/$cmd" ]; then
    say "The token was not accepted (used up or expired), but $cmd is installed in $dir already; run \\"$cmd update\\" to update it."
    installed=kept
    return 0
  elif [ "$status" != 200 ]; then
    message="$(sed -n 's/.*"message":"\\([^"]*\\)".*/\\1/p' "$tmp/resolve")"
    fail "$server answered $status: \${message:-$(cat "$tmp/resolve")}"
  fi`,
  afterCli: `say "$cli is installed: $bin_dir/$cli"
`,
  next: `say "Next: $cli login --server $server"`,
  npmInstallComment: `    # Optional platform binaries are not needed by this installation.`,
  productComment: `# Installs one product and records its installation.
`,
};
const INSTALL_SCRIPT_TEMPLATE = `#!/bin/sh
@intro@set -eu

usage() {
  cat <<'USAGE'
@usage@
USAGE
}

cli=@CLI@
cli_product=@CLI_PRODUCT@
cli_display_name=@CLI_DISPLAY_NAME@
cli_env_prefix=@CLI_ENV_PREFIX@
@command@
server="@DEFAULT_SERVER@"
server_explicit=0
token=""
@name@
prefix="\${NOCOBASE_CLI_INSTALL_DIR:-}"
@prefix@
bin_dir="\${NOCOBASE_CLI_BIN_DIR:-}"
@variables@
dry_run=0
require_value() {
  [ $# -ge 2 ] && [ -n "$2" ] || { usage >&2; exit 2; }
}
while [ $# -gt 0 ]; do
  case "$1" in
@parseServer@
    --token) require_value "$@"; token="\${2:-}"; shift 2 ;;
@parseRunner@
    --prefix) require_value "$@"; prefix="\${2:-}"; shift 2 ;;
@parsePrefix@
    --bin-dir) require_value "$@"; bin_dir="\${2:-}"; shift 2 ;;
@parseService@
    --dry-run) dry_run=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done
@validate@
if [ -z "$server" ] || [ -z "$token" ]; then
  usage >&2
  exit 2
fi
server="\${server%/}"
prefix="\${prefix:-$HOME/.local/share/$cli}"
@defaultPrefix@
bin_dir="\${bin_dir:-$HOME/.local/bin}"

# Escape control bytes, quotes and backslashes even for a standalone package without Node.
json_string() {
  printf '%s' "$1" | LC_ALL=C od -An -v -tu1 | LC_ALL=C awk '{
    for (i=1; i<=NF; i++) {
      if ($i < 32 || $i == 34 || $i == 92) printf "%cu%04x", 92, $i
      else printf "%c", $i
    }
  }'
}

say() { printf '%s\\n' "$*"; }
fail() { printf '%s install: %s\\n' "$cli" "$*" >&2; exit 1; }
run() {
  if [ "$dry_run" = 1 ]; then
    say "+ $*"
  else
    "$@"
  fi
}

@credentials@
case "$(uname -s)" in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) fail "$cli runs on macOS and Linux, not on $(uname -s). On Windows, use WSL." ;;
esac
case "$(uname -m)" in
  arm64|aarch64) arch=arm64 ;;
  x86_64|amd64) arch=x64 ;;
  *) fail "Unsupported processor: $(uname -m)." ;;
esac
target="\${NOCOBASE_CLI_TARGET:-$os-$arch}"

command -v curl >/dev/null 2>&1 || fail "curl is required."
command -v tar >/dev/null 2>&1 || fail "tar is required."
if command -v sha256sum >/dev/null 2>&1; then
  sha256() { sha256sum "$1" | cut -d ' ' -f 1; }
elif command -v shasum >/dev/null 2>&1; then
  sha256() { shasum -a 256 "$1" | cut -d ' ' -f 1; }
else
  fail "sha256sum or shasum is required to check the download."
fi

@pnpm@
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT INT TERM
@registered@
field() { sed -n "s/^$1=//p" "$tmp/resolve" | head -n 1; }

# Compare the HTTP origins curl uses, including non-default ports.
http_origin() {
  authority="\${1#*://}"
  authority="\${authority%%[/?#]*}"
  case "$authority" in ''|*@*) return 1 ;; esac
  case "$1" in
    https://*) authority="https://\${authority%:443}" ;;
    http://*) authority="http://\${authority%:80}" ;;
    *) return 1 ;;
  esac
  printf '%s' "$authority" | LC_ALL=C sed 'y/ABCDEFGHIJKLMNOPQRSTUVWXYZ/abcdefghijklmnopqrstuvwxyz/'
}

# curl resolves Location (including relative URLs). Check each hop before sending the product credential again.
get_product() {
  request_url="$1"
  output="$2"
  shift 2
  redirects=0
  while :; do
    response="$(curl --no-location --globoff --proto '=http,https' "$@" -o "$output" -w '%{http_code} %{redirect_url}' -H "$header: $token" -- "$request_url")" ||
      fail "Could not reach $server."
    status="\${response%% *}"
    case "$status" in
      301|302|303|307|308)
        request_url="\${response#* }"
        next_origin="$(http_origin "$request_url")" && [ "$next_origin" = "$server_origin" ] ||
          fail "HTTP $status: the installer requires a redirect to the same server. Check the gateway for $server."
        redirects=$((redirects + 1))
        [ "$redirects" -le 5 ] || fail "Too many redirects from $server."
        ;;
      *) printf '%s' "$status"; return ;;
    esac
  done
}
server_origin="$(http_origin "$server")" || fail "Use an HTTP(S) server URL without credentials."

# A universal package carries no Node: sets node_bin to the node on PATH when it is Node.js 24 or newer, and fails
# saying how to install one otherwise. require_node <command>.
require_node() {
  node_hint="Install Node.js 24 or newer (https://nodejs.org/en/download, or with a version manager: nvm install 24), open a new shell so that node is on PATH, and run this command again."
  node_bin="$(command -v node 2>/dev/null || true)"
  [ -n "$node_bin" ] || fail "$1 needs Node.js 24 or newer, and node is not on PATH. $node_hint"
  node_version="$("$node_bin" -p 'process.versions.node' 2>/dev/null || true)"
  case "$node_version" in
    ''|*[!0-9.]*) fail "$1 needs Node.js 24 or newer, and $node_bin does not say its version. $node_hint" ;;
  esac
  [ "\${node_version%%.*}" -ge 24 ] || fail "$1 needs Node.js 24 or newer; $node_bin is $node_version. $node_hint"
}

# A package the application names on npm is installed with npm: sets npm_bin to NOCOBASE_NPM or the npm on PATH, and
# fails saying how to get one otherwise. require_npm <command>.
require_npm() {
  npm_bin="\${NOCOBASE_NPM:-$(command -v npm 2>/dev/null || true)}"
  if [ -z "$npm_bin" ] || [ ! -x "$npm_bin" ]; then
    fail "$1 is installed from npm, and npm is not on PATH. npm comes with Node.js: install Node.js 24 or newer from https://nodejs.org/en/download (a version manager such as nvm installs npm too), or set NOCOBASE_NPM to its path, and run this command again."
  fi
}

# The launcher of a version installed from npm: <version>/bin/<command> starts node_modules/.bin/<command> with the
# first Node.js 24 or newer it finds, as the universal tarball's launcher does.
write_npm_launcher() {
  cat <<'LAUNCHER'
${npmLauncherScript()}LAUNCHER
}

@productComment@install_product() {
  product="$1"
  dir="$2"
  mode="$3"
  cmd="\${4:-$product}"
  installed=new
  status="$(get_product "$server@DIST_RESOLVE@?format=env&accept=npm" "$tmp/resolve" -sS)" || exit 1
@resolveFailure@
  kind="$(field kind)"
  version="$(field version)"
  case "$version" in
    ''|.|..|*[!0-9A-Za-z.+-]*) fail "The server named an unexpected version: $version" ;;
  esac
  universal=""
  if [ "$kind" = npm ]; then
    package="$(field package)"
    case "$package" in
      ''|*[!0-9a-z@/._~-]*) fail "The server named an unexpected npm package: $package" ;;
    esac
    require_node "$cmd"
    require_npm "$cmd"
    say "$cmd $version comes from npm ($package@$version) and runs on this machine's Node.js $node_version ($node_bin)."
  else
    url="$(field url)"
    checksum="$(field sha256)"
    case "$url" in
      /*) ;;
      *) fail "The server named an unexpected download: $url" ;;
    esac
    case "$checksum" in
      *[!0-9a-f]*|'') fail "The server named an unexpected checksum: $checksum" ;;
    esac
    universal="$(field universal)"
    if [ "$universal" = true ]; then
      require_node "$cmd"
      say "$cmd $version runs on this machine's Node.js $node_version ($node_bin)."
    fi
  fi

  dest="$dir/versions/$version"
  if [ -x "$dest/bin/$cmd" ] || [ -x "$dest/bin/$product" ]; then
    say "$cmd $version for $target is already installed in $dest."
  elif [ "$kind" = npm ]; then
    say "Installing $package@$version with npm ..."
    run rm -rf "$dest.partial"
    run mkdir -p "$dest.partial"
@npmInstallComment@
    run "$npm_bin" install --prefix "$dest.partial" --no-save --no-audit --no-fund --omit=optional "$package@$version"
    if [ "$dry_run" = 0 ]; then
      [ -e "$dest.partial/node_modules/.bin/$product" ] || fail "$package@$version provides no $product command."
      mkdir -p "$dest.partial/bin"
      write_npm_launcher >"$dest.partial/bin/$product"
      chmod 755 "$dest.partial/bin/$product"
    fi
    run rm -rf "$dest"
    run mv "$dest.partial" "$dest"
  else
    say "Downloading $cmd $version for $target from $server ..."
    if [ "$dry_run" = 1 ]; then
      say "+ download $server$url"
    else
      status="$(get_product "$server$url" "$tmp/$product.tar.gz" --progress-bar --show-error)" || exit 1
      [ "$status" = 200 ] || fail "Download of $product from $server answered $status."
      actual="$(sha256 "$tmp/$product.tar.gz")"
      [ "$actual" = "$checksum" ] || fail "The download does not match its SHA-256 (expected $checksum, got $actual)."
      say "Checksum verified."
    fi
    run rm -rf "$dest.partial"
    run mkdir -p "$dest.partial"
    run tar -xzf "$tmp/$product.tar.gz" -C "$dest.partial" --strip-components=1
    run rm -rf "$dest"
    run mv "$dest.partial" "$dest"
  fi
  # The package carries the product's command; the name it is installed as is a link to it, also in a version that was
  # installed under another name before.
  if [ "$dry_run" = 0 ] && [ "$cmd" != "$product" ] && [ -x "$dest/bin/$product" ] && [ ! -e "$dest/bin/$cmd" ]; then
    ln -sfn "$product" "$dest/bin/$cmd"
  fi
  run ln -sfn "versions/$version" "$dir/current"
  if [ "$universal" = true ] || [ "$kind" = npm ]; then
    # The launcher's first choice, so a service that does not have this shell's PATH runs the same Node.
    run ln -sfn "$node_bin" "$dir/node"
  fi
  run mkdir -p "$bin_dir"
  run ln -sfn "$dir/current/bin/$cmd" "$bin_dir/$cmd"
  if [ "$dry_run" = 0 ]; then
    printf '{\\n  "prefix": "%s",\\n  "binLink": "%s",\\n  "mode": "%s"\\n}\\n' "$(json_string "$dir")" "$(json_string "$bin_dir/$cmd")" "$mode" >"$dir/install.json"
    if [ "$mode" = cli ] && { [ "$cmd" != "$product" ] || [ -n "$cli_display_name" ] || [ -n "$cli_env_prefix" ]; }; then
      {
        printf '{\\n  "bin": "%s",\\n  "product": "%s"' "$(json_string "$cmd")" "$(json_string "$product")"
        if [ -n "$cli_display_name" ]; then
          printf ',\\n  "displayName": "%s"' "$(json_string "$cli_display_name")"
        fi
        if [ -n "$cli_env_prefix" ]; then
          printf ',\\n  "envPrefix": "%s"' "$(json_string "$cli_env_prefix")"
        fi
        printf '\\n}\\n'
      } >"$dir/brand.json"
    elif [ "$mode" = cli ]; then
      # Installed as the packaged command: an earlier name must not keep renaming it.
      rm -f "$dir/brand.json"
    fi
  fi
}

# 1. The CLI.
previous_cli="$(readlink "$prefix/current" 2>/dev/null || true)"
install_product "$cli_product" "$prefix" cli "$cli"
# Reuse the saved ACP service definitions after switching current, including every profile.
if [ "$installed" = new ] && [ "$previous_cli" != "$(readlink "$prefix/current" 2>/dev/null || true)" ]; then
  run "$prefix/current/bin/$cli" acp service restart || say "Could not restart background connections. Run $cli acp service restart to retry."
fi
@afterCli@
case ":$PATH:" in
  *":$bin_dir:"*) ;;
  *) say "Add $bin_dir to your PATH to run $cli from a shell: export PATH=\\"$bin_dir:\\$PATH\\"" ;;
esac
@next@
`;
export function createInstallRoutes(options: InstallRoutesOptions): Hono {
  const router = new Hono();
  router.get(
    '/installScript',
    describeRoute(
      options.openapi ?? {
        tags: ['CliDistribution'],
        summary: 'Get the CLI install script',
        operationId: 'cliDistributionInstallScript',
        ...cliRoute(false),
        security: [],
        responses: {
          200: {
            description: 'A POSIX shell script.',
            content: { 'text/x-shellscript': { schema: { type: 'string' } } },
          },
          500: apiErrorResponse(500),
        },
      },
    ),
    (context) =>
      context.body(
        installScript({
          cli: options.cli(),
          ...(options.product?.() ? { product: options.product() } : {}),
          ...(options.displayName?.()
            ? { displayName: options.displayName() }
            : {}),
          ...(options.envPrefix?.() ? { envPrefix: options.envPrefix() } : {}),
          server: requestedServer(context, options),
          ...(options.distBase === undefined
            ? {}
            : { distBase: options.distBase }),
          ...(options.extensions ? { extensions: options.extensions } : {}),
        }),
        200,
        {
          'content-type': 'text/x-shellscript; charset=utf-8',
          'cache-control': 'private, no-store',
        },
      ),
  );
  return router;
}
