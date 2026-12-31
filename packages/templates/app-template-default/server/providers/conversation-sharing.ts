import type { Application } from '@nocobase/app-server/application';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { ServiceProvider } from '@nocobase/service-provider';

/** The application's directory of people for the agents plugin, which owns no user model: sharing and names. */
export default class ConversationSharingProvider extends ServiceProvider<Application> {
  public readonly name = 'app/conversation-sharing';
  public override async boot(): Promise<void> {
    // A composition without the agents plugin has no directory to provide.
    if (!this.app.container.has(agentsToken)) return;
    const list = async (
      conn: import('@nocobase/db').DatabaseConnection,
      query?: { id?: string; q?: string; offset: number; limit: number },
    ) =>
      conn.repository<{ id: string; name: string }>('user').findMany({
        filter: (f) =>
          f.and([
            ...(query?.id ? [f.string('id').eq(query.id)] : []),
            ...(query?.q
              ? [f.string('name').includes(query.q, { mode: 'insensitive' })]
              : []),
            f.string('kind').eq('person'),
            f.date('disabledAt').empty(),
            f.date('deletedAt').empty(),
          ]),
        select: (s) => s.fields('id', 'name'),
        sort: (s) => [s.field('name').asc(), s.field('id').asc()],
        ...(query ? { offset: query.offset, limit: query.limit } : {}),
      });
    this.app.container.resolve(agentsToken).people.provide({
      list,
      search: list,
      names: async (conn, ids) =>
        new Map(
          (
            await conn
              .repository<{ id: string; name: string }>('user')
              .findMany({
                filter: (f) => f.or(ids.map((id) => f.string('id').eq(id))),
                select: (s) => s.fields('id', 'name'),
              })
          ).map((user) => [user.id, user.name]),
        ),
      inactive: async (conn, ids) =>
        new Set(
          (
            await conn.repository<{ id: string }>('user').findMany({
              filter: (f) =>
                f.and([
                  f.or(ids.map((id) => f.string('id').eq(id))),
                  f.or([
                    f.date('disabledAt').notEmpty(),
                    f.date('deletedAt').notEmpty(),
                  ]),
                ]),
              select: (s) => s.fields('id'),
            })
          ).map((user) => user.id),
        ),
    });
  }
}
