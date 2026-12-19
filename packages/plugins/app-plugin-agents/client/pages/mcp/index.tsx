import { useTranslation } from '@nocobase/i18n/client';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import {
  McpSettingsContent,
  type McpPageLayoutProps,
} from '@nocobase/app-plugin-agents/client/page-kit/mcp';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the MCP Server settings route. */
export function McpPage(): ReactElement {
  return <McpSettingsContent layout={Layout} />;
}

const Page: ComponentType = withAgents(McpPage);
export default Page;

function Layout({ status, children }: McpPageLayoutProps): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <PageContainer>
      <PageHeader
        title={
          <span className='flex flex-wrap items-center gap-2'>
            {t('mcp.title')}
            {status}
          </span>
        }
        description={t('mcp.description')}
      />
      {children}
    </PageContainer>
  );
}
