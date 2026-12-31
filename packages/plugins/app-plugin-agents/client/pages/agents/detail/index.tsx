import { useParams } from 'react-router';
import { RouteChildPage } from '#components/route-child-page';
import { AgentDetailView } from '@nocobase/app-plugin-agents/client/page-kit/agentsDetail';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the agentsDetail route. */
export function AgentDetailPage(): ReactElement {
  const { agentId = '' } = useParams();
  return (
    <RouteChildPage>
      <AgentDetailView key={agentId} agentId={agentId} />
    </RouteChildPage>
  );
}

const Page: ComponentType = withAgents(AgentDetailPage);
export default Page;
