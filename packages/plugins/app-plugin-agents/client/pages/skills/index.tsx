import { useTranslation } from '@nocobase/i18n/client';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { SkillsContent } from '@nocobase/app-plugin-agents/client/page-kit/skills';
import type { PageLayoutProps } from '@nocobase/app-plugin-agents/client/page-scope';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the skills route. */
export function SkillsPage(): ReactElement {
  return <SkillsContent layout={Layout} />;
}

const Page: ComponentType = withAgents(SkillsPage);
export default Page;

function Layout({ actions, children }: PageLayoutProps): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <PageContainer>
      <PageHeader
        title={t('skills.title')}
        description={t('skills.description')}
        actions={actions}
      />
      {children}
    </PageContainer>
  );
}
