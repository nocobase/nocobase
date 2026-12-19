import { RouteChildPage } from '#components/route-child-page';
import { NewSkill } from '@nocobase/app-plugin-agents/client/page-kit/skillsNew';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the skillsNew route. */
export function NewSkillPage(): ReactElement {
  return (
    <RouteChildPage>
      <NewSkill />
    </RouteChildPage>
  );
}

const Page: ComponentType = withAgents(NewSkillPage);
export default Page;
