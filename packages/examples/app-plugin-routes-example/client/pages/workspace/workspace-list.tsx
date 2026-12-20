import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRight } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useLocation } from 'react-router';

import { BOX_TITLES, isWorkspaceBox, WORKSPACE_REQUESTS } from './data.js';

/** One box of the request desk: its sample requests, each leading to its detail with the box it came from. */
export default function WorkspaceList(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-routes-example');
  const { pathname } = useLocation();
  const segment = pathname.split('/').at(-1);
  const box = isWorkspaceBox(segment) ? segment : 'inbox';
  const requests = WORKSPACE_REQUESTS.filter((entry) => entry.box === box);
  return (
    <section className='mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>{t(BOX_TITLES[box])}</h1>
        <p className='text-sm text-muted-foreground'>
          {t('workspaceListDescription')}
        </p>
      </header>
      <ul className='divide-y rounded-xl border'>
        {requests.map((entry) => (
          <li key={entry.id}>
            <Link
              to={`/routes-workspace/${entry.id}?from=${box}`}
              className='flex items-center justify-between px-4 py-3 text-sm hover:bg-muted'
            >
              <span className='font-medium'>
                {t('workspaceRequest', { id: entry.id })}
              </span>
              <ChevronRight className='size-4 text-muted-foreground' />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
