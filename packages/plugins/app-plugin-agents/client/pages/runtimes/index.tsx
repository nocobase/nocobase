import { useTranslation } from '@nocobase/i18n/client';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RuntimesContent } from '@nocobase/app-plugin-agents/client/page-kit/runtimes';
import type { PageLayoutProps } from '@nocobase/app-plugin-agents/client/page-scope';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the runtimes route. */
export function RuntimesPage(): ReactElement {
  return <RuntimesContent layout={Layout} />;
}

const Page: ComponentType = withAgents(RuntimesPage);
export default Page;

function Layout({ actions, children }: PageLayoutProps): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <PageContainer>
      <PageHeader
        title={t('runtimes.title')}
        description={t('runtimes.description')}
        actions={actions}
      />
      {children}
    </PageContainer>
  );
}
