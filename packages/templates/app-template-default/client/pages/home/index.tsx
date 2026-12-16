import { useTranslation } from '@nocobase/i18n/client';
import {
  CheckIcon,
  CopyIcon,
  MessageSquareTextIcon,
  SparklesIcon,
} from 'lucide-react';
import { type ReactElement, useMemo } from 'react';
import { Link } from 'react-router';

import { PageContainer } from '#components/page-container';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Card, CardDescription, CardTitle } from '#components/ui/card';

import { useRouteAccess, useRouteTree } from '../../routing/route-context.js';
import { CAPABILITIES } from './capabilities.js';
import {
  capabilityTargets,
  type CapabilityTarget,
} from './capability-targets.js';
import { useCopy } from './use-copy.js';

const STEPS = ['describe', 'build', 'review'] as const;

/** Product names, the same in every language. */
const EDITION_LABELS = { pro: 'Pro', enterprise: 'Enterprise' } as const;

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

/** The built-in capabilities the viewer can open, each card leading straight to its page. */
function Capabilities(): ReactElement | null {
  const { t } = useTranslation();
  const routes = useRouteTree();
  const { denied, loading } = useRouteAccess();
  const targets = useMemo(
    () => (loading ? [] : capabilityTargets(CAPABILITIES, routes, denied)),
    [routes, denied, loading],
  );
  if (!targets.length) return null;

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
          {t('home.capabilitiesDescription')}
        </p>
      </div>
      <ul className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
        {targets.map((target) => (
          <li key={target.capability.id} className='flex'>
            <CapabilityCard target={target} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function CapabilityCard({
  target: { capability, path },
}: {
  readonly target: CapabilityTarget;
}): ReactElement {
  const { t, i18n } = useTranslation();
  const prefix = `home.capabilities.${capability.id}`;
  const copy = capability.copy?.[i18n.language] ?? capability.copy?.['en-US'];
  const Icon = capability.icon;

  return (
    <Link
      to={path}
      className='group flex w-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
    >
      <Card className='w-full flex-row items-start gap-3 px-4 transition-[box-shadow,background-color] duration-200 ease-out group-hover:bg-hover group-hover:shadow-sm motion-reduce:transition-none'>
        <span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary transition-colors duration-200 ease-out group-hover:bg-primary/10 motion-reduce:transition-none'>
          <Icon className='size-4' aria-hidden />
        </span>
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
          <div className='flex items-center justify-between gap-2'>
            <CardTitle className='text-sm font-semibold'>
              {copy?.title ?? t(`${prefix}.title`)}
            </CardTitle>
            {capability.edition ? (
              // ui-component-exception: names the commercial edition the capability comes with, not a status
              <Badge variant='outline' className='text-primary'>
                {EDITION_LABELS[capability.edition]}
              </Badge>
            ) : null}
          </div>
          <CardDescription className='leading-6'>
            {copy?.description ?? t(`${prefix}.description`)}
          </CardDescription>
        </div>
      </Card>
    </Link>
  );
}
