import { NatsConnection, connect, JSONCodec } from 'nats';
import { Pool } from 'pg';
import { NATS_SUBJECTS } from '@project/types';
import { exec } from 'child_process';
import { promisify } from 'util';
import 'dotenv/config';

const execPromise = promisify(exec);

describe('Permission Service Integration Tests', () => {
  let natsClient: NatsConnection;
  let serviceProcess: any;
  let dbPool: Pool;

  jest.setTimeout(20000);

  beforeAll(async () => {
    console.log(process.env.PGHOST, process.env.PGUSER)
    dbPool = new Pool({
        host: 'localhost',
        port: 5432,
        user: 'postgres',
        password: 'your_password',
        database: 'permissions_db',
      });
      
      await dbPool.query('TRUNCATE TABLE permissions RESTART IDENTITY;');
      console.log('Таблица permissions очищена.');
  
      console.log('Запуск сервиса прав в тестовом режиме...');
  
      const serviceEnv: NodeJS.ProcessEnv = {
          ...process.env,
          PGHOST: 'localhost',
          PGPORT: '5432',
          PGUSER: 'postgres',
          PGPASSWORD: 'your_password',
          PGDATABASE: 'permissions_db',
          NATS_URL: 'nats://localhost:4222',
      };

      serviceProcess = exec('ts-node-dev src/index.ts', {
        cwd: './packages/service',
        env: serviceEnv,
      });
    
    serviceProcess.stdout?.on('data', (data: string) => console.log(`[SERVICE LOG]: ${data.toString()}`));
    serviceProcess.stderr?.on('data', (data: string) => console.error(`[SERVICE ERR]: ${data.toString()}`));

    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('Сервис запущен.');

    natsClient = await connect({ servers: 'nats://localhost:4222' });
  });

  afterAll(async () => {
    serviceProcess?.kill('SIGINT');
    await new Promise(resolve => setTimeout(resolve, 500));
    await natsClient?.close();
    await dbPool?.end();
  });
  test('should grant, list, check, and revoke permissions correctly', async () => {
    const jc = JSONCodec();
    const apiKey = `test-api-key-${Date.now()}`;
    const permission = { module: 'billing', action: 'view' };

    let listResponse = await natsClient.request(NATS_SUBJECTS.LIST, jc.encode({ apiKey }));
    expect(jc.decode(listResponse.data)).toEqual({ permissions: [] });

    const grantPayload = { apiKey, ...permission };
    let grantResponse = await natsClient.request(NATS_SUBJECTS.GRANT, jc.encode(grantPayload));
    expect(jc.decode(grantResponse.data)).toEqual({ status: 'ok' });

    let checkResponse = await natsClient.request(NATS_SUBJECTS.CHECK, jc.encode(grantPayload));
    expect(jc.decode(checkResponse.data)).toEqual({ allowed: true });
    
    listResponse = await natsClient.request(NATS_SUBJECTS.LIST, jc.encode({ apiKey }));
    expect(jc.decode(listResponse.data)).toEqual({ permissions: [permission] });

    let revokeResponse = await natsClient.request(NATS_SUBJECTS.REVOKE, jc.encode(grantPayload));
    expect(jc.decode(revokeResponse.data)).toEqual({ status: 'ok' });

    checkResponse = await natsClient.request(NATS_SUBJECTS.CHECK, jc.encode(grantPayload));
    expect(jc.decode(checkResponse.data)).toEqual({ allowed: false });
  });
});