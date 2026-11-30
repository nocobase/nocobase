/**
 * What the skill library shows of its skills, worked out from the list: its tabs (every skill, the global ones, those
 * nothing uses) and what a search finds.
 */
import type { SkillListItem } from '../../../shared/skills.js';

export const SKILL_TABS = ['all', 'global', 'unused'] as const;

export type SkillTab = (typeof SKILL_TABS)[number];

/**
 * Used by nothing: not global, loaded by no agent and attached nowhere else. A list from before these were reported
 * counts as used.
 */
export const isUnused = (
  skill: Pick<SkillListItem, 'global' | 'agents' | 'elsewhere'>,
): boolean =>
  skill.global === false &&
  skill.elsewhere === false &&
  skill.agents !== undefined &&
  skill.agents.length === 0;

export function inSkillTab(
  skill: Pick<SkillListItem, 'global' | 'agents' | 'elsewhere'>,
  tab: SkillTab,
): boolean {
  if (tab === 'global') return skill.global === true;
  if (tab === 'unused') return isUnused(skill);
  return true;
}

/** Whether a search finds the skill: by its name or description. */
export function matchesSkill(
  skill: Pick<SkillListItem, 'name' | 'description'>,
  q: string,
): boolean {
  const needle = q.trim().toLocaleLowerCase();
  if (!needle) return true;
  return `${skill.name}\n${skill.description}`
    .toLocaleLowerCase()
    .includes(needle);
}
