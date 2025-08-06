import { KV, NatsConnection } from 'nats';
import { Permission } from '@project/types';

const BUCKET_NAME = 'permissions_cache';

export class PermissionCache {
  private kv: KV;

  private constructor(kv: KV) {
    this.kv = kv;
  }

  public static async create(nc: NatsConnection) {
    const js = nc.jetstream();
    const kv = await js.views.kv(BUCKET_NAME, {
      history: 1,
    });
    return new PermissionCache(kv);
  }

  async get(apiKey: string): Promise<Permission[] | null> {
    const entry = await this.kv.get(apiKey);
    
    if (!entry || entry.value.length === 0) {
      return null;
    }
    
    try {
      return JSON.parse(entry.string());
    } catch (error) {
      console.error(`Ошибка парсинга кэша для ключа ${apiKey}:`, error);
      return null;
    }
  }

  async set(apiKey: string, permissions: Permission[]): Promise<void> {
    await this.kv.put(apiKey, JSON.stringify(permissions));
  }

  async invalidate(apiKey: string): Promise<void> {
    await this.kv.delete(apiKey);
  }
}