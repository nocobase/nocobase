import { useParams } from 'react-router';
import { RouteChildPage } from '#components/route-child-page';
import { SkillView } from '@nocobase/app-plugin-agents/client/page-kit/skills-detail';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the skills-detail route. */
export function SkillDetailPage(): ReactElement {
  const { skillId = '' } = useParams();
  return (
    <RouteChildPage>
      <SkillView key={skillId} skillId={skillId} />
    </RouteChildPage>
  );
}

const Page: ComponentType = withAgents(SkillDetailPage);
export default Page;
