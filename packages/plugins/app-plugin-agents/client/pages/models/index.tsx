import { useTranslation } from '@nocobase/i18n/client';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { ModelServicesContent } from '@nocobase/app-plugin-agents/client/page-kit/models';
import type { PageLayoutProps } from '@nocobase/app-plugin-agents/client/page-scope';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the models route. */
export function ModelsPage(): ReactElement {
  return <ModelServicesContent layout={Layout} />;
}

const Page: ComponentType = withAgents(ModelsPage);
export default Page;

function Layout({ actions, children }: PageLayoutProps): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <PageContainer>
      <PageHeader
        title={t('models.title')}
        description={t('models.description')}
        actions={actions}
      />
      {children}
    </PageContainer>
  );
}
