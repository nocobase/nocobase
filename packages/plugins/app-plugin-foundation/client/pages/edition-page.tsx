import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { StatusBadge } from '#components/status-badge';
import { buttonVariants } from '#components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import { Separator } from '#components/ui/separator';
import { ClientApplicationContext } from '@nocobase/app-client';
import {
  FORUM_URL,
  portalUrl,
  readPartnerCode,
  websiteUrl,
} from '@nocobase/app-plugin-foundation/client/page-kit';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { Check, ExternalLink } from 'lucide-react';
import { useContext, useId, type ReactElement } from 'react';

/** What each commercial edition adds for an application; the pricing page has the whole comparison and the prices. */
const EDITIONS = [
  {
    id: 'professional',
    features: [
      'approvals',
      'lifecycle',
      'sso',
      'databases',
      'studio',
      'support',
    ],
  },
  {
    id: 'enterprise',
    features: [
      'orgChart',
      'audit',
      'architecture',
      'cluster',
      'studio',
      'priority',
    ],
  },
] as const;

/**
 * The edition a Community application runs on, what the commercial editions add, and where to buy one or ask about it.
 * Prices stay on the website: an application installed today still shows this page after they change.
 */
export default function EditionPage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-foundation');
  const config = useContext(ClientApplicationContext)?.config;
  const templateVersion =
    config?.public.get('app.templateVersion') ??
    config?.public.get('app.version');
  const partnerCode = readPartnerCode(
    config?.public.get('foundation.partner.code'),
  );
  const upgradeId = useId();
  const contactId = useId();

  return (
    <PageContainer>
      <PageHeader
        title={t('editionSupport.title')}
        description={t('editionSupport.description')}
      />
      <div className='flex max-w-4xl flex-col gap-6'>
        <Card>
          <CardHeader>
            <CardTitle className='flex flex-wrap items-center gap-2'>
              <h2>{t('editionSupport.current.title')}</h2>
              {templateVersion ? (
                <StatusBadge>{`v${templateVersion}`}</StatusBadge>
              ) : null}
            </CardTitle>
            <CardDescription>
              {t('editionSupport.current.description')}
            </CardDescription>
          </CardHeader>
        </Card>

        <section aria-labelledby={upgradeId}>
          <Card>
            <CardHeader>
              <CardTitle>
                <h2 id={upgradeId}>{t('editionSupport.upgrade.title')}</h2>
              </CardTitle>
              <CardDescription>
                {t('editionSupport.upgrade.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className='flex flex-col gap-4'>
              <Separator />
              <div className='grid divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0'>
                {EDITIONS.map(({ id, features }, index) => (
                  // ui-component-exception: two fixed descriptions of what an edition adds, side by side, not a list of records
                  <div
                    key={id}
                    className={cn(
                      'flex flex-col gap-3',
                      index === 0
                        ? 'pb-5 md:pr-6 md:pb-0'
                        : 'pt-5 md:pt-0 md:pl-6',
                    )}
                  >
                    <div className='flex flex-col gap-1'>
                      <h3 className='font-medium'>
                        {t(`editionSupport.${id}.title`)}
                      </h3>
                      <p className='leading-5 text-muted-foreground md:min-h-10'>
                        {t(`editionSupport.${id}.description`)}
                      </p>
                    </div>
                    <div className='flex flex-col gap-2.5'>
                      <p className='text-xs font-medium text-muted-foreground'>
                        {t(`editionSupport.${id}.includes`)}
                      </p>
                      <ul className='flex flex-col gap-2 leading-6'>
                        {features.map((feature) => (
                          <li key={feature} className='flex gap-2'>
                            <Check
                              aria-hidden
                              className='mt-1 size-4 shrink-0 text-primary'
                            />
                            <span>
                              {t(`editionSupport.${id}.features.${feature}`)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter className='flex flex-wrap gap-2'>
              <OutboundLink
                href={portalUrl(partnerCode)}
                label={t('editionSupport.upgrade.portal')}
              />
              <OutboundLink
                href={websiteUrl('pricing', i18n.language)}
                label={t('editionSupport.upgrade.pricing')}
                variant='outline'
              />
            </CardFooter>
          </Card>
        </section>

        <section aria-labelledby={contactId}>
          <Card>
            <CardHeader>
              <CardTitle>
                <h2 id={contactId}>{t('editionSupport.contact.title')}</h2>
              </CardTitle>
              <CardDescription>
                {t('editionSupport.contact.description')}
              </CardDescription>
            </CardHeader>
            <CardFooter className='flex flex-wrap gap-2'>
              <OutboundLink
                href={websiteUrl('contact', i18n.language)}
                label={t('editionSupport.contact.sales')}
                variant='outline'
              />
              <OutboundLink
                href={FORUM_URL}
                label={t('editionSupport.contact.forum')}
                variant='ghost'
              />
            </CardFooter>
          </Card>
        </section>
      </div>
    </PageContainer>
  );
}

function OutboundLink({
  href,
  label,
  variant,
}: {
  readonly href: string;
  readonly label: string;
  readonly variant?: 'outline' | 'ghost';
}): ReactElement {
  return (
    <a
      className={cn(buttonVariants({ variant }))}
      href={href}
      rel='noopener noreferrer'
      target='_blank'
    >
      {label}
      <ExternalLink aria-hidden data-icon='inline-end' />
    </a>
  );
}
