import { useTranslation } from '@nocobase/i18n/client';
import {
  createElement,
  Suspense,
  use,
  useEffect,
  type ComponentType,
  type ReactElement,
} from 'react';
import {
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { Skeleton } from '#components/ui/skeleton';
import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import { useLocalizedText } from './localized-text.js';
import type { AuthorizationRuleTabProps } from './extensions.js';
import {
  ruleKeyOfPath,
  ruleTabHref,
  type RuleTab,
} from './readable-rule-tabs.js';
// One load per registered loader, so switching back to a kind of rule does not load it again.
const modules = new WeakMap<
  RuleTab['component'],
  Promise<{ readonly default: ComponentType<AuthorizationRuleTabProps> }>
>();
function loadRule(
  tab: RuleTab,
): Promise<{ readonly default: ComponentType<AuthorizationRuleTabProps> }> {
  let module = modules.get(tab.component);
  if (!module) {
    module = tab.component();
    modules.set(tab.component, module);
  }
  return module;
}

function RuleContent({ tab }: { readonly tab: RuleTab }): ReactElement {
  // The loaded module's component is the same one every time it renders, as `lazy()` would return.
  return createElement(use(loadRule(tab)).default);
}

/** Renders the current rule panel, with its address, tabs, and existing permission checks. */
export function RulePanels({
  tabs,
}: {
  readonly tabs: readonly RuleTab[] | undefined;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useLocalizedText();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const requested = params.get('rule') ?? ruleKeyOfPath(pathname);
  const current =
    tabs?.find((tab) => tab.key === requested) ??
    (tabs?.length ? tabs[0] : undefined);
  // An address naming a kind that is not there to read moves to the kind shown, so the address and the tab agree.
  const moveTo =
    current && requested !== null && requested !== current.key
      ? ruleTabHref(current.key)
      : undefined;
  useEffect(() => {
    if (moveTo) void navigate(moveTo, { replace: true });
  }, [moveTo, navigate]);
  return (
    <>
      {tabs && tabs.length > 0 && current ? (
        <Tabs
          value={current.key}
          onValueChange={(next) => {
            if (typeof next !== 'string' || next === current.key) return;
            // Each kind of rule keeps its own search and page, so none of the previous one's carries over.
            void navigate(ruleTabHref(next));
          }}
        >
          <TabsList aria-label={t('settings.dataRules')}>
            {tabs.map((tab) => (
              <TabsTrigger key={tab.key} value={tab.key}>
                {text(tab.title)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}
      {tabs === undefined || moveTo ? (
        <Skeleton className='h-64 w-full' />
      ) : current ? (
        <Suspense fallback={<Skeleton className='h-64 w-full' />}>
          <RuleContent key={current.key} tab={current} />
        </Suspense>
      ) : (
        <p className='text-sm text-muted-foreground'>
          {t('settings.noDataRules')}
        </p>
      )}
      {/* The old `create` and `:key/edit` addresses, which redirect back here. */}
      <Outlet />
    </>
  );
}
