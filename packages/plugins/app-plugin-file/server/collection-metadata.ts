import {
  DirectoryCollectionMetadataStore,
  validateCollectionMetadataDocument,
  type CollectionMetadataDocument,
  type CollectionMetadataStore,
  type CollectionMetadataStoreConfig,
  type DatabaseConnection,
  type DatabaseDriverRuntimeContext,
} from '@nocobase/db';

const pageSize = 1000;
type Client = Awaited<
  ReturnType<DatabaseDriverRuntimeContext['resolveClient']>
>;

export async function* listCollectionMetadata(
  connection: DatabaseConnection,
  configuredStore?: CollectionMetadataStore | CollectionMetadataStoreConfig,
): AsyncIterable<CollectionMetadataDocument> {
  if (configuredStore) {
    const store =
      'initialize' in configuredStore
        ? configuredStore
        : new DirectoryCollectionMetadataStore({
            directory: configuredStore.directory,
          });
    await store.initialize();
    let cursor: string | undefined;
    do {
      const page = await store.list({ limit: pageSize, cursor });
      for (const { name } of page.items) {
        const stored = await store.get(name);
        if (stored) yield stored.document;
      }
      cursor = page.nextCursor;
    } while (cursor);
    return;
  }

  // The built-in store's list() reads the document but returns only a summary.
  // Read the same pages with the document included to avoid one lookup per Collection.
  await connection.connect();
  const client = await connection.client<Client>();
  let after: string | undefined;
  do {
    const query = client('__nocobase_collection_metadata')
      .select<{ name: string; document: unknown }[]>('name', 'document')
      .orderBy('name', 'asc')
      .limit(pageSize + 1);
    if (after !== undefined) query.where('name', '>', after);
    const rows = await query;
    for (const { document } of rows.slice(0, pageSize)) {
      yield validateCollectionMetadataDocument(
        typeof document === 'string' ? JSON.parse(document) : document,
      );
    }
    after = rows.length > pageSize ? rows[pageSize - 1].name : undefined;
  } while (after !== undefined);
}
