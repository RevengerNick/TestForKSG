
import 'dotenv/config';
import { connect, ConnectionOptions, JSONCodec } from 'nats';
import { NATS_SUBJECTS, ErrorCode } from '@project/types';
import { Db } from './db';
import { PermissionCache } from './cache';
import { PermissionService } from './permission.service';
import { logger } from './logger';
import { AppError } from './errors';
import { decodeOrThrow } from './validatePayload';

import {
  validateListPayload,
  validateGrantPayload,
} from './validatePayload';

async function start() {
  logger.info('Запуск сервиса прав...');
  
  const natsOptions: ConnectionOptions = {
    servers: process.env.NATS_URL || 'localhost:4222',
  };

  if (process.env.NATS_USER && process.env.NATS_PASS) {
    natsOptions.user = process.env.NATS_USER;
    natsOptions.pass = process.env.NATS_PASS;
    logger.info(`Подключение к NATS с пользователем: ${natsOptions.user}`);
  }

  const nc = await connect(natsOptions);
  logger.info(`Подключено к NATS по адресу ${nc.getServer()}`);
  const dbPool = Db.getInstance();
  
  const jc = JSONCodec();
  
  const cache = await PermissionCache.create(nc);
  const permissionService = new PermissionService(dbPool, cache);
  
  async function subscribe(subject: string, validator: (data: any) => void, serviceMethod: (data: any) => Promise<any>) {
    const sub = nc.subscribe(subject);
    logger.info(`Подписка на тему ${subject} создана.`);
    for await (const msg of sub) {
      let data: unknown;
      try {
        data = decodeOrThrow(msg);
        logger.info({ subject: msg.subject, request: data }, `[${subject}] Получен запрос`);
        
        validator(data);
        const result = await serviceMethod.call(permissionService, data);
        msg.respond(jc.encode(result));

      } catch (error) {
        logger.error({ err: error, request: data }, `[${subject}] Ошибка`);
        if (error instanceof AppError) {
          msg.respond(jc.encode({ error: { code: error.code, message: error.message } }));
        } else {
          msg.respond(jc.encode({ error: { code: ErrorCode.UNKNOWN_ERROR, message: 'Неизвестная ошибка сервера.' } }));
        }
      }
    }
  }

  subscribe(NATS_SUBJECTS.GRANT, validateGrantPayload, async (data) => {
    await permissionService.grant(data);
    return { status: 'ok' };
  });

  subscribe(NATS_SUBJECTS.REVOKE, validateGrantPayload, async (data) => {
    await permissionService.revoke(data);
    return { status: 'ok' };
  });

  subscribe(NATS_SUBJECTS.LIST, validateListPayload, async (data) => {
    const permissions = await permissionService.list(data); 
    return { permissions };
  });

  subscribe(NATS_SUBJECTS.CHECK, validateGrantPayload, async (data) => { 
    const allowed = await permissionService.check(data);
    return { allowed: allowed };
  });

  logger.info('Сервис готов к приему запросов по всем темам.');

  const shutdown = async () => {
    logger.info('Получен сигнал завершения. Закрываем соединения...');
    await nc.close();
    await dbPool.close();
    logger.info('Все соединения закрыты. Завершение работы.');
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch(err => {
  logger.error({ err }, 'Критическая ошибка при запуске сервиса:');
  process.exit(1);
});