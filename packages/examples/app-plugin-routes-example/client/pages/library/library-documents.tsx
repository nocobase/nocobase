import { useTranslation } from '@nocobase/i18n/client';
import { FileText } from 'lucide-react';
import type { ReactElement } from 'react';
import { useParams } from 'react-router';

import {
  documentsInFolder,
  documentsWithLabel,
  findFolder,
  LIBRARY_LABELS,
} from './data.js';

/** The documents of the folder or the label the URL names. */
export default function LibraryDocuments(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-routes-example');
  const { folderId, labelId } = useParams();
  const folder = findFolder(folderId);
  const label = LIBRARY_LABELS.find((entry) => entry.id === labelId);
  const documents = folder
    ? documentsInFolder(folder)
    : label
      ? documentsWithLabel(label.id)
      : [];
  const title = folder
    ? t(folder.title)
    : label
      ? t(label.title)
      : t('libraryMissing');
  return (
    <section className='mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>{title}</h1>
        <p className='text-sm text-muted-foreground'>
          {t('libraryDescription')}
        </p>
      </header>
      {documents.length ? (
        <ul className='divide-y rounded-xl border'>
          {documents.map((document) => (
            <li
              key={document.id}
              className='flex items-center gap-3 px-4 py-3 text-sm'
            >
              <FileText className='size-4 text-muted-foreground' />
              <span className='font-medium'>
                {t('libraryDocument', { id: document.id })}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className='text-sm text-muted-foreground'>{t('libraryEmpty')}</p>
      )}
    </section>
  );
}
