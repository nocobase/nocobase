import type { NativeHistoryQuery } from '../../online/agent/types.js';
import type { MessageRecord, messagesRepo } from './conversation.store.js';

export function messagePageRows(
  repo: ReturnType<typeof messagesRepo>,
  id: string,
  query: NativeHistoryQuery,
  options: { cutoffSeq?: number; runner?: boolean } = {},
): PromiseLike<MessageRecord[]> {
  const { cutoffSeq, runner } = options;
  return repo.findMany({
    filter: (f) =>
      f.and([
        f.string('conversationId').eq(id),
        ...(cutoffSeq === undefined ? [] : [f.number('seq').lte(cutoffSeq)]),
        ...(query.ids
          ? [
              f.or(
                query.ids.map((key) =>
                  runner && key.startsWith('runner:')
                    ? f.string('runId').eq(key.slice(7).split(':')[0])
                    : f.string('id').eq(key),
                ),
              ),
            ]
          : []),
        ...(query.before !== undefined
          ? [f.number('seq').lt(query.before)]
          : []),
        ...(query.after !== undefined ? [f.number('seq').gt(query.after)] : []),
      ]),
    sort: (s) =>
      query.after !== undefined || query.ids
        ? s.field('seq').asc()
        : s.field('seq').desc(),
    ...(runner && query.ids
      ? {}
      : { limit: query.ids ? query.ids.length : query.limit + 1 }),
  });
}
