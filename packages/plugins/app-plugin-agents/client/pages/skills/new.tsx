import { RouteChildPage } from '#components/route-child-page';
import { NewSkill } from '@nocobase/app-plugin-agents/client/page-kit/skills-new';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the skills-new route. */
export function NewSkillPage(): ReactElement {
  return (
    <RouteChildPage>
      <NewSkill />
    </RouteChildPage>
  );
}

const Page: ComponentType = withAgents(NewSkillPage);
export default Page;
