import { useTranslation } from '@nocobase/i18n/client';
import { ChevronDownIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import type { AuthorizationDecision } from '../authorization-client.js';
import { useLocalizedText } from './localized-text.js';
import { useOperatorNames } from './permission-check-load.js';
import type { CheckContext } from './permission-check-context.js';
import {
  scopeDetails,
  scopeLayers,
  type ScopeDetail,
} from './permission-check-model.js';
import { collectionTitles } from './permission-workspace.js';

/**
 * Where the records a conditional decision reaches come from, one data scope after another under its registered title:
 * the role scope, default access and sharing rules that add records, then the restriction rules that limit them, and
 * last what an API key keeps of them.
 */
export function ScopeChain({
  decision,
  context,
  resource,
  action,
  roleTitle,
  conditions = false,
}: {
  readonly decision: AuthorizationDecision;
  readonly context: CheckContext;
  readonly resource: { readonly type: string; readonly id: string };
  readonly action: string;
  readonly roleTitle: (key: string) => string;
  /** Also show each scope's conditions, the raw filter it resolves to. */
  readonly conditions?: boolean;
}): ReactElement | null {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useLocalizedText();
  const details = scopeDetails(decision, useOperatorNames());
  if (!details.length) return null;
  const registered = collectionTitles(context.catalog);
  const declared = context.catalog.sections
    .flatMap((section) => section.subsections)
    .flatMap((sub) => sub.resources)
    .find((item) => item.type === resource.type && item.id === resource.id)
    ?.dataScopes?.[action];
  // The scope's registered title, such as "Customers", never the table's name when one is registered.
  const scopeTitle = (collection: string): string => {
    const scope = declared?.find((item) => item.collection === collection);
    const title =
      scope &&
      !(
        typeof scope.title === 'string' &&
        (scope.title === scope.key || scope.title === scope.collection)
      )
        ? scope.title
        : registered.get(collection);
    return title === undefined ? collection : text(title);
  };
  const ruleTitle = (plugin: string, id: string): string => {
    const rule = context.rules.kinds
      ?.find((entry) => entry.kind.key === plugin)
      ?.rules?.find((item) => item.key === id);
    return rule?.title === undefined ? id : text(rule.title);
  };
  const selectionLabel = (
    selection: ScopeDetail['selections'][number]['selection'],
  ): string =>
    selection.type === 'all'
      ? t('settings.defaultAccess.all')
      : selection.type === 'records'
        ? t('settings.defaultAccess.records', {
            count: selection.ids?.length ?? 0,
          })
        : selection.type === 'recordAccess' && selection.key
          ? text(
              context.catalog.recordAccess.find(
                (entry) => entry.key === selection.key,
              )?.title ?? selection.key,
            )
          : selection.type;
  return (
    <ul className='flex flex-col gap-3' data-slot='permission-scope-details'>
      {details.map((detail) => (
        <li
          key={detail.collection}
          className='flex flex-col gap-1'
          data-slot='permission-scope-chain'
        >
          <span className='font-medium text-foreground'>
            {scopeTitle(detail.collection)}
          </span>
          <ol className='flex flex-col gap-0.5 text-muted-foreground'>
            {scopeLayers(detail).map(({ layer, entries }) => (
              <li
                key={layer}
                data-slot='permission-scope-layer'
                data-layer={layer}
                className='flex flex-wrap gap-x-1'
              >
                <span className='text-foreground'>
                  {t(`settings.permissionCheck.layer.${layer}`)}
                </span>
                <span>
                  {entries.length
                    ? entries
                        .map((entry) =>
                          // A key's limit is the key's own: it names no role or rule.
                          layer === 'keyScope'
                            ? selectionLabel(entry.selection)
                            : `${selectionLabel(entry.selection)} · ${
                                layer === 'role'
                                  ? roleTitle(entry.source.id)
                                  : ruleTitle(
                                      entry.source.plugin,
                                      entry.source.id,
                                    )
                              }`,
                        )
                        .join('; ')
                    : t('settings.permissionCheck.layer.none')}
                </span>
              </li>
            ))}
          </ol>
          {conditions && detail.conditions && (
            <span className='text-xs text-muted-foreground'>
              {t('settings.permissionCheck.scopeConditions')}{' '}
              <code className='break-all'>{detail.conditions}</code>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** "Within a data scope", opening the chain of where its records come from. */
export function ScopeBadge({
  label,
  ...props
}: Parameters<typeof ScopeChain>[0] & {
  /** What the badge says, such as the operation it is for. */
  readonly label?: string;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type='button'
            data-slot='permission-scope'
            className='inline-flex h-5 items-center gap-0.5 rounded-4xl border border-border px-2 text-xs font-medium text-foreground underline-offset-4 hover:bg-muted hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none'
          />
        }
      >
        {label ?? t('settings.permissionCheck.withinScope')}
        <ChevronDownIcon aria-hidden className='size-3' />
      </PopoverTrigger>
      <PopoverContent align='start' className='w-80 text-sm'>
        <div className='font-medium'>
          {t('settings.permissionCheck.scopeTitle')}
        </div>
        <ScopeChain {...props} />
      </PopoverContent>
    </Popover>
  );
}
