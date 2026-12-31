import { useTranslation } from '@nocobase/i18n/client';
import {
  useDemoSignIn,
  DemoAccountChooser,
} from '@nocobase/app-plugin-demo-mode/client/page-kit';
import { Link } from 'react-router';

import type { ReactElement } from 'react';

export default function DemoSignInPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-demo-mode');
  const signIn = useDemoSignIn();
  return (
    <main className='flex min-h-svh items-center justify-center bg-background p-4 text-foreground'>
      <section className='w-full max-w-md space-y-4'>
        <header className='space-y-1'>
          <h1 className='text-xl font-semibold'>{t('accounts.title')}</h1>
          <p className='text-sm text-muted-foreground'>
            {t('accounts.description')}
          </p>
        </header>
        <DemoAccountChooser t={t} state={signIn} />
        <Link to='/login' className='inline-block text-sm underline'>
          {t('accounts.password')}
        </Link>
      </section>
    </main>
  );
}
