import type {
  ConnectionInput,
  ConnectionRecord,
  IntegrationConfigStore,
  OpenConnection,
} from '../tokens.js';
import type { DefaultConnectionsService } from './connections.js';

/** The `connections` table behind the configuration store, the only implementation in this release. */
export class DatabaseIntegrationConfigStore implements IntegrationConfigStore {
  public constructor(private readonly connections: DefaultConnectionsService) {}

  public list(integration?: string): Promise<readonly ConnectionRecord[]> {
    return this.connections.list(integration);
  }

  public get(id: string): Promise<ConnectionRecord | undefined> {
    return this.connections.get(id);
  }

  public secretsSet(id: string): Promise<readonly string[]> {
    return this.connections.secretsSet(id);
  }

  public open(id: string): Promise<OpenConnection | undefined> {
    return this.connections.open(id);
  }

  public create(input: ConnectionInput): Promise<ConnectionRecord> {
    return this.connections.create(input);
  }

  public update(
    id: string,
    input: Partial<Omit<ConnectionInput, 'integration' | 'id'>>,
  ): Promise<ConnectionRecord> {
    return this.connections.update(id, input);
  }

  public remove(id: string): Promise<boolean> {
    return this.connections.remove(id);
  }

  public async checkpoint(id: string): Promise<() => Promise<void>> {
    const snapshot = await this.connections.snapshot(id);
    return () => this.connections.restore(id, snapshot);
  }
}
