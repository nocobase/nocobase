import { ListError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { ShieldAlert } from 'lucide-react';
import type { ReactElement } from 'react';

import { EXAMPLE_PACKAGE } from '../../shared/access.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { RefreshButton } from '../components/refresh-button.js';
import { StatusBadge } from '../components/status-badge.js';
import { Alert, AlertDescription } from '../components/ui/alert.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs.js';
import { ClientPreview } from '../settings/client-preview.js';
import { NamedProviders } from '../settings/named-providers.js';
import { ServerSettings } from '../settings/server-settings.js';
import { useExampleSettings } from '../settings/use-example-settings.js';

export default function ExampleSettingsPage(): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  const { settings, loading, refresh, write } = useExampleSettings();

  if (!settings)
    return (
      <PageContainer>
        {loading ? (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('page.loading')}
          </p>
        ) : (
          <ListError title={t('page.loadError')} onRetry={refresh} />
        )}
      </PageContainer>
    );

  const readOnly = !settings.storeEnabled || !settings.canManage;
  return (
    <PageContainer>
      <PageHeader
        title={t('page.title')}
        description={t('page.subtitle')}
        actions={
          <>
            <StatusBadge tone={settings.storeEnabled ? 'info' : 'warning'}>
              {t('page.storeBadge', { name: settings.storeName })}
            </StatusBadge>
            <RefreshButton
              label={t('page.refresh')}
              refreshing={loading}
              onRefresh={refresh}
            />
          </>
        }
      />
      {!settings.storeEnabled ? (
        <Alert role='status'>
          <ShieldAlert className='text-(--status-warning)!' />
          <AlertDescription>
            {t('page.storeDisabledNotice', { name: settings.storeName })}
          </AlertDescription>
        </Alert>
      ) : null}
      <Tabs defaultValue='basic' className='gap-4'>
        <TabsList variant='line'>
          <TabsTrigger value='basic'>{t('page.tabs.basic')}</TabsTrigger>
          <TabsTrigger value='providers'>
            {t('page.tabs.providers')}
            <StatusBadge>{settings.providers.length}</StatusBadge>
          </TabsTrigger>
        </TabsList>
        {/* Both stay mounted, so moving between them keeps what was typed. */}
        <TabsContent value='basic' keepMounted>
          <div className='grid gap-6 lg:grid-cols-2'>
            <ServerSettings
              settings={settings}
              readOnly={readOnly}
              write={write}
            />
            <ClientPreview />
          </div>
        </TabsContent>
        <TabsContent value='providers' keepMounted>
          <NamedProviders
            settings={settings}
            readOnly={readOnly}
            write={write}
          />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
