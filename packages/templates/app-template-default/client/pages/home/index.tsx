import {
  CommandDialog,
  usePluginRows,
} from '@nocobase/app-plugin-foundation/client/page-kit';
import { useTranslation } from '@nocobase/i18n/client';
import {
  CheckIcon,
  CopyIcon,
  MessageSquareTextIcon,
  SparklesIcon,
} from 'lucide-react';
import {
  type ReactElement,
  type ReactNode,
  useId,
  useMemo,
  useState,
} from 'react';
import { Link } from 'react-router';

import { PageContainer } from '#components/page-container';
import { StatusBadge } from '#components/status-badge';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Card, CardDescription, CardTitle } from '#components/ui/card';

import {
  useAllowedPageIds,
  useRouteAccess,
  useRouteTree,
} from '../../routing/route-context.js';
import { CAPABILITIES, type Capability } from './capabilities.js';
import {
  capabilityCards,
  capabilityTargets,
  unregisteredCapabilities,
  type CapabilityCardTarget,
} from './capability-targets.js';
import { useCopy } from './use-copy.js';

const STEPS = ['describe', 'build', 'review'] as const;

/** Product names, the same in every language. */
const EDITION_LABELS = { pro: 'Pro', enterprise: 'Enterprise' } as const;

/** System settings › Plugins: who may open it may read which plugins the application has installed. */
const PLUGINS_PAGE = '@nocobase/app-plugin-foundation:plugins';

/**
 * How long the installed plugins read for the cards stay current. Plugins change only when the application is
 * rebuilt or `pnpm dev` restarts, and a source checkout reads every plugin's manifest and its own source to answer.
 */
const PLUGINS_STALE_TIME = 5 * 60 * 1000;

export default function HomePage(): ReactElement {
  return (
    <PageContainer>
      <AgentIntro />
      <Capabilities />
    </PageContainer>
  );
}

/** The first part of the page: development here happens by asking a coding agent, which the steps and sample show. */
function AgentIntro(): ReactElement {
  const { t } = useTranslation();
  const { copied, copy } = useCopy();
  const example = t('home.example.text');

  return (
    <section className='grid gap-8 rounded-2xl border border-border bg-card p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center'>
      <div className='flex flex-col gap-6'>
        <div className='flex flex-col gap-4'>
          <p className='flex items-center gap-2 text-sm font-medium text-primary'>
            <SparklesIcon className='size-4' aria-hidden />
            {t('home.platform')}
          </p>
          <h1 className='font-heading text-3xl font-semibold tracking-[-0.035em] text-balance md:text-4xl'>
            {t('home.title')}
          </h1>
          <p className='text-base leading-7 text-muted-foreground'>
            {t('home.description')}
          </p>
        </div>
        <ol className='flex flex-col gap-3'>
          {STEPS.map((step, index) => (
            <li key={step} className='flex gap-3'>
              <span className='flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary'>
                {index + 1}
              </span>
              <div className='flex flex-col gap-0.5'>
                <span className='text-sm font-medium'>
                  {t(`home.steps.${step}.title`)}
                </span>
                <span className='text-sm text-muted-foreground'>
                  {t(`home.steps.${step}.description`)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <figure className='flex flex-col overflow-hidden rounded-xl border border-primary/10 bg-card shadow-sm'>
        <figcaption className='flex items-center justify-between gap-2 border-b border-primary/10 px-4 py-2.5'>
          <span className='flex items-center gap-2 text-sm font-medium'>
            <MessageSquareTextIcon
              className='size-4 text-primary'
              aria-hidden
            />
            {t('home.example.title')}
          </span>
          <Button
            variant='ghost'
            size='sm'
            onClick={() => {
              copy(example);
            }}
          >
            {copied ? (
              <CheckIcon data-icon='inline-start' />
            ) : (
              <CopyIcon data-icon='inline-start' />
            )}
            {copied ? t('home.prompt.copiedShort') : t('home.prompt.copy')}
          </Button>
        </figcaption>
        <p className='bg-primary/5 px-4 py-4 text-sm leading-7 whitespace-pre-line'>
          {example}
        </p>
        <p className='border-t border-primary/10 px-4 py-2.5 text-xs text-muted-foreground'>
          {t('home.example.hint')}
        </p>
      </figure>
    </section>
  );
}

/**
 * The built-in capabilities the viewer can open, each card leading straight to its page. A viewer who may see
 * System settings › Plugins also sees, in their place in the list, the capabilities whose plugin the application has
 * installed without enabling it; such a card opens the command that enables it.
 */
function Capabilities(): ReactElement | null {
  const { t } = useTranslation();
  const routes = useRouteTree();
  const { denied, loading } = useRouteAccess();
  const allowed = useAllowedPageIds();
  const targets = useMemo(
    () => (loading ? [] : capabilityTargets(CAPABILITIES, routes, denied)),
    [routes, denied, loading],
  );
  const unregistered = useMemo(
    () => unregisteredCapabilities(CAPABILITIES, routes),
    [routes],
  );
  // Only who may read the plugins asks for them: anyone else would get 403 and could not enable one anyway.
  const { rows, packageManager, deployed } = usePluginRows({
    enabled: allowed.has(PLUGINS_PAGE) && unregistered.length > 0,
    staleTime: PLUGINS_STALE_TIME,
  });
  const cards = useMemo(() => {
    const candidates = new Set(
      unregistered.map(({ packageName }) => packageName),
    );
    // The plugins page offers the same command for each of them.
    const enableable = new Set(
      rows
        .filter(
          ({ enabled, status, plugin }) =>
            !enabled &&
            status !== 'unknown' &&
            candidates.has(plugin.packageName),
        )
        .map(({ plugin }) => plugin.packageName),
    );
    return capabilityCards(CAPABILITIES, targets, enableable);
  }, [rows, targets, unregistered]);
  const [enabling, setEnabling] = useState<string>();
  if (!cards.length) return null;
  const notEnabled = cards.some(({ kind }) => kind === 'enable');

  return (
    <section
      aria-labelledby='home-capabilities'
      className='flex flex-col gap-4'
    >
      <div className='flex flex-col gap-1'>
        <h2 id='home-capabilities' className='text-base font-medium'>
          {t('home.capabilitiesTitle')}
        </h2>
        <p className='text-sm text-muted-foreground'>
          {notEnabled
            ? t('home.capabilitiesDescriptionWithNotEnabled')
            : t('home.capabilitiesDescription')}
        </p>
      </div>
      <ul className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
        {cards.map((card) => (
          <li key={card.capability.id} className='flex'>
            <CapabilityCard card={card} onEnable={setEnabling} />
          </li>
        ))}
      </ul>
      {notEnabled ? (
        <CommandDialog
          open={
            enabling ? { kind: 'enable', packageName: enabling } : undefined
          }
          rows={rows}
          packageManager={packageManager}
          deployed={deployed}
          onClose={() => setEnabling(undefined)}
        />
      ) : null}
    </section>
  );
}

function CapabilityCard({
  card,
  onEnable,
}: {
  readonly card: CapabilityCardTarget;
  /** Opens the enable command of the plugin a card that is not enabled names. */
  readonly onEnable: (packageName: string) => void;
}): ReactElement {
  const { t, i18n } = useTranslation();
  const descriptionId = useId();
  const { capability } = card;
  const prefix = `home.capabilities.${capability.id}`;
  const copy = capability.copy?.[i18n.language] ?? capability.copy?.['en-US'];
  const title = copy?.title ?? t(`${prefix}.title`);
  const description = copy?.description ?? t(`${prefix}.description`);
  const className =
    'group flex w-full rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

  if (card.kind === 'page')
    return (
      <Link to={card.path} className={className}>
        <CardBody
          capability={capability}
          title={title}
          description={description}
        />
      </Link>
    );
  return (
    // ui-component-exception: the whole card opens the dialog, like the link of an enabled card; Button's height, padding, centering, border, hover and press offset would all have to be overridden
    <button
      type='button'
      className={className}
      aria-haspopup='dialog'
      aria-label={t('home.notEnabledLabel', { title })}
      aria-describedby={descriptionId}
      onClick={() => onEnable(card.packageName)}
    >
      <CardBody
        capability={capability}
        title={title}
        description={description}
        descriptionId={descriptionId}
        status={
          <StatusBadge tone='neutral'>{t('home.notEnabled')}</StatusBadge>
        }
      />
    </button>
  );
}

function CardBody({
  capability,
  title,
  description,
  descriptionId,
  status,
}: {
  readonly capability: Capability;
  readonly title: string;
  readonly description: string;
  readonly descriptionId?: string;
  /** Marks a capability whose plugin is not enabled, whose icon is then muted. */
  readonly status?: ReactNode;
}): ReactElement {
  const Icon = capability.icon;
  return (
    <Card className='w-full flex-row items-start gap-3 px-4 transition-[box-shadow,background-color] duration-200 ease-out group-hover:bg-hover group-hover:shadow-sm motion-reduce:transition-none'>
      <span
        className={
          status
            ? 'flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground'
            : 'flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary transition-colors duration-200 ease-out group-hover:bg-primary/10 motion-reduce:transition-none'
        }
      >
        <Icon className='size-4' aria-hidden />
      </span>
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <div className='flex items-center justify-between gap-2'>
          <CardTitle className='text-sm font-semibold'>{title}</CardTitle>
          <div className='flex shrink-0 items-center gap-1.5'>
            {status}
            {capability.edition ? (
              // ui-component-exception: names the commercial edition the capability comes with, not a status
              <Badge variant='outline' className='text-primary'>
                {EDITION_LABELS[capability.edition]}
              </Badge>
            ) : null}
          </div>
        </div>
        <CardDescription id={descriptionId} className='leading-6'>
          {description}
        </CardDescription>
      </div>
    </Card>
  );
}
