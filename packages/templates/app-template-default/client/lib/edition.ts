/**
 * The NocoBase product edition this application was created as, read from its own `package.json`. It has no React
 * dependency so the server's configuration can read it as well as the shell.
 */
import manifest from '../../package.json' with { type: 'json' };

export type ProductEdition = 'ce' | 'pro' | 'ee';

const EXPLICIT_EDITIONS: Readonly<Record<string, ProductEdition>> = {
  ce: 'ce',
  community: 'ce',
  pro: 'pro',
  professional: 'pro',
  ee: 'ee',
  enterprise: 'ee',
};

const OFFICIAL_TEMPLATE_PREFIX = '@nocobase/app-template-';

const TEMPLATE_SUFFIX_EDITIONS: Readonly<Record<string, ProductEdition>> = {
  default: 'ce',
  pro: 'pro',
  enterprise: 'ee',
  'multi-app': 'ee',
  'sub-app': 'ee',
  'multi-portal': 'ee',
};

/**
 * Resolves the NocoBase product edition (`ce` / `pro` / `ee`) from an explicit `nocobase.edition` declaration or the
 * recorded official template package. Custom third-party templates without an edition declaration return undefined.
 */
export function resolveSidebarEdition(
  declaredEdition: unknown,
  templatePackage: string | undefined,
): ProductEdition | undefined {
  if (typeof declaredEdition === 'string') {
    const normalized = declaredEdition.trim().toLowerCase();
    if (Object.hasOwn(EXPLICIT_EDITIONS, normalized)) {
      return EXPLICIT_EDITIONS[normalized];
    }
  }
  if (!templatePackage?.startsWith(OFFICIAL_TEMPLATE_PREFIX)) return undefined;
  const suffix = templatePackage.slice(OFFICIAL_TEMPLATE_PREFIX.length);
  return Object.hasOwn(TEMPLATE_SUFFIX_EDITIONS, suffix)
    ? TEMPLATE_SUFFIX_EDITIONS[suffix]
    : undefined;
}

// create-app records the original package before renaming the generated application.
const metadata: typeof manifest.nocobase & {
  templatePackage?: string;
  edition?: string;
} = manifest.nocobase;

/** The official template this application was created from, or the template itself while it is developed. */
export const templatePackage: string | undefined =
  metadata.templatePackage ??
  (manifest.name.startsWith(OFFICIAL_TEMPLATE_PREFIX)
    ? manifest.name
    : undefined);

export const appEdition: ProductEdition | undefined = resolveSidebarEdition(
  metadata.edition,
  templatePackage,
);

/**
 * Whether the sidebar footer may show the application's own title, subtitle and link: a Professional and Enterprise
 * feature. Community applications, and applications from templates that declare no edition, keep the NocoBase footer.
 */
export function allowsCustomSidebarFooter(
  edition: ProductEdition | undefined,
): boolean {
  return edition === 'pro' || edition === 'ee';
}
