import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Outlet } from 'react-router';
import { Spinner } from '#components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import {
  PageContainer,
  PageHeader,
  SettingsLoadError,
} from '@nocobase/app-plugin-authentication/client/settings-components';

import {
  useAuthenticationSettingsPage,
  Issues,
  AuthenticatorsTab,
  SessionTab,
} from '@nocobase/app-plugin-authentication/client/page-parts/authentication-settings-page';

export default function AuthenticationSettingsPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authentication');
  const { settings, tab, place, select, show, open, staysOnItem, tabs } =
    useAuthenticationSettingsPage();
  const editing = {
    onSaved: settings.replace,
    onReload: settings.refetch,
    reloading: settings.isFetching,
  };
  return (
    <PageContainer>
      <PageHeader
        title={t('settings.title')}
        description={t('settings.description')}
      />
      {settings.isPending ? (
        <div className='flex justify-center py-12'>
          <Spinner />
        </div>
      ) : settings.data ? (
        <>
          <Issues settings={settings.data} onOpen={open} />
          <Tabs
            value={tab}
            onValueChange={(value) =>
              select(tabs.find((name) => name === value) ?? tab)
            }
          >
            <div className='-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0'>
              <TabsList variant='line'>
                {tabs.map((name) => (
                  <TabsTrigger key={name} value={name}>
                    {t(`settings.tabs.${name}`)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            <TabsContent value='authenticators' className='mt-4 space-y-4'>
              <AuthenticatorsTab
                settings={settings.data}
                place={place}
                show={show}
                open={open}
                staysOnItem={staysOnItem}
                {...editing}
              />
            </TabsContent>
            <TabsContent value='session' className='mt-4 space-y-4'>
              <SessionTab settings={settings.data} {...editing} />
            </TabsContent>
          </Tabs>
        </>
      ) : (
        <SettingsLoadError
          onRetry={settings.refetch}
          retrying={settings.isFetching}
        />
      )}
      {/* The guides are child routes that cover this page. */}
      <Outlet />
    </PageContainer>
  );
}
