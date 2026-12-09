import { useTranslation } from '@nocobase/i18n/client';
import { ConversationWorkspace } from '@nocobase/app-plugin-agents/client/page-kit/agentConversations';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the agentConversations route. */
export function MyConversations(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <ConversationWorkspace
      heading={
        <h1 className='truncate text-base font-semibold'>
          {t('myConversations')}
        </h1>
      }
    />
  );
}

const Page: ComponentType = withAgents(MyConversations);
export default Page;
