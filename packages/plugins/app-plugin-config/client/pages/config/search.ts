/** What a search or a state filter finds in each section. */
import {
  matchesQuery,
  matchesStatus,
  searchTexts,
  type ItemFilters,
} from './filters.js';
import type { ConfigItem } from '../../lib/api.js';
import { groupTitle, variantTitle } from './labels.js';
import { buildEntries, type SectionInfo } from './model.js';
import type { ConfigShell } from './shell.js';

export interface SectionHits {
  readonly section: SectionInfo;
  /** Entry names that match, by group path; a group listed with none matching shows its whole card. */
  readonly groups: ReadonlyMap<string, readonly string[] | undefined>;
  readonly items: readonly ConfigItem[];
}

/** What a search or a state filter finds in a section; `undefined` when nothing. */
export function sectionHits(
  shell: ConfigShell,
  section: SectionInfo,
  filters: ItemFilters,
): SectionHits | undefined {
  const pending: ReadonlySet<string> = new Set(shell.pending.keys());
  const title = shell.text(section.registration?.title) ?? section.key;
  const query = filters.query;
  const sectionNamed = matchesQuery(query, [section.key, title]);
  const itemMatches = (item: ConfigItem) =>
    matchesStatus(item, filters.status, pending) &&
    (sectionNamed ||
      matchesQuery(
        query,
        searchTexts(
          item,
          shell.labels.title(item.path),
          shell.labels.description(item.path),
        ),
      ));
  const groups = new Map<string, readonly string[] | undefined>();
  for (const group of section.groups) {
    // The types a group offers are not its entries: only the group's own path and title show the whole card.
    const groupNamed =
      sectionNamed ||
      matchesQuery(query, [group.path, groupTitle(shell, group)]);
    const entries = buildEntries(group, shell.items).filter(
      (entry) =>
        entry.leaves.some(itemMatches) ||
        // A state filter keeps the entries with a leaf in that state, which a name or type title then narrows.
        (entry.leaves.some((leaf) =>
          matchesStatus(leaf, filters.status, pending),
        ) &&
          matchesQuery(query, [
            entry.name,
            entry.variant,
            entry.variant !== undefined
              ? variantTitle(shell, group, entry.variant)
              : undefined,
          ])),
    );
    if (entries.length)
      groups.set(
        group.path,
        entries.map((entry) => entry.name),
      );
    else if (
      groupNamed &&
      (filters.status === 'all' ||
        (filters.status === 'editable' && group.writable && shell.canEdit))
    )
      groups.set(group.path, undefined);
  }
  const items = section.scalars.filter(itemMatches);
  if (!groups.size && !items.length) return undefined;
  return { section, groups, items };
}
