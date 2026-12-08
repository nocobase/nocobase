/**
 * The knowledge page: a space's documents with the spaces it inherits (`KnowledgeView`), filling the page below the
 * application's header. The application names the space (route option `space`, or the `space` prop where it routes the
 * page itself) and may word the title and the spaces.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import {
  KnowledgeView,
  type KnowledgeViewLabels,
} from '@nocobase/app-plugin-knowledge/client/knowledge-view';
import {
  DEFAULT_SPACE,
  type SpaceRef,
} from '@nocobase/app-plugin-knowledge/shared/knowledge';

export interface KnowledgePageProps {
  readonly space?: SpaceRef;
  /** The page's heading; the plugin's "Knowledge" without it. */
  readonly title?: ReactNode;
  readonly labels?: KnowledgeViewLabels;
  /** Application-owned actions beside the sidebar title. */
  readonly titleActions?: ReactNode;
  readonly onProposalDecided?: () => void;
}

export default function KnowledgePage({
  space = DEFAULT_SPACE,
  title,
  labels,
  titleActions,
  onProposalDecided,
}: KnowledgePageProps = {}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-knowledge');
  return (
    <section className='h-[calc(100svh-4rem)] min-h-96 p-4 md:p-6'>
      <KnowledgeView
        space={space}
        titleActions={titleActions}
        className='h-full'
        title={
          <h1 className='truncate font-heading text-lg font-semibold'>
            {title ?? t('knowledge.title')}
          </h1>
        }
        {...(labels ? { labels } : {})}
        {...(onProposalDecided ? { onProposalDecided } : {})}
      />
    </section>
  );
}
