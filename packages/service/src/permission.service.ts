import { Permission, ListRequest, CheckRequest, GrantRequest, RevokeRequest } from '@project/types';
import { PermissionCache } from './cache';
import { Db } from './db';
import { logger } from './logger';

export class PermissionService {
  constructor(private db: Db, private cache: PermissionCache) {}

  async grant(data: GrantRequest): Promise<void> {
    await this.db.grant(data.apiKey, data.module, data.action);
    await this.cache.invalidate(data.apiKey);
  }

  async revoke(data: RevokeRequest): Promise<void> {
    await this.db.revoke(data.apiKey, data.module, data.action);
    await this.cache.invalidate(data.apiKey);
  }

  async list(data: ListRequest): Promise<Permission[]> {
    const cachedPermissions = await this.cache.get(data.apiKey);
    if (cachedPermissions) {
      logger.info({ apiKey: data.apiKey }, `Ключ найден в кэше.`);
      return cachedPermissions;
    }
  
    logger.info({ apiKey: data.apiKey }, `Ключа нет в кэше, запрос к БД...`);
    const dbPermissions = await this.db.list(data.apiKey);
    await this.cache.set(data.apiKey, dbPermissions);
    logger.info({ apiKey: data.apiKey, count: dbPermissions.length }, `Ключ сохранен в кэш.`);
    return dbPermissions;
  }

  async check(data: CheckRequest): Promise<boolean> {
    const userPermissions = await this.list({ apiKey: data.apiKey });
    
    return userPermissions.some(
      p => p.module === data.module && p.action === data.action
    );
  }
}