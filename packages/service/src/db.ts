import { Pool } from 'pg';

export class Db {
    private static instance: Db;
    private pool: Pool;
    public async close(): Promise<void> {
      await this.pool.end();
      console.log('Пул соединений с БД закрыт.');
    }
    private constructor() {
        this.pool = new Pool({
          host: process.env.PGHOST,
          port: parseInt(process.env.PGPORT || '5432', 10),
          user: process.env.PGUSER,
          password: process.env.PGPASSWORD,
          database: process.env.PGDATABASE,
        });
        console.log('Пул соединений с БД создан.');
    }
    
    public static getInstance(): Db {
        if (!Db.instance) {
            Db.instance = new Db();
        }
        return Db.instance;
    }
  
    async grant(apiKey: string, module: string, action: string): Promise<void> {
      const query = `
        INSERT INTO permissions (api_key, module, action) 
        VALUES ($1, $2, $3) 
        ON CONFLICT (api_key, module, action) DO NOTHING;
      `;
      await this.pool.query(query, [apiKey, module, action]);
    }
  
    async revoke(apiKey: string, module: string, action: string): Promise<void> {
      const query = `
        DELETE FROM permissions 
        WHERE api_key = $1 AND module = $2 AND action = $3;
      `;
      await this.pool.query(query, [apiKey, module, action]);
    }
  
    async list(apiKey: string): Promise<{ module: string, action: string }[]> {
      const query = `
        SELECT module, action FROM permissions WHERE api_key = $1;
      `;
      const result = await this.pool.query(query, [apiKey]);
      return result.rows;
    }

    async apiKeyExists(apiKey: string): Promise<boolean> {
        const query = 'SELECT 1 FROM permissions WHERE api_key = $1 LIMIT 1;';
        const result = await this.pool.query(query, [apiKey]);
        return result.rows.length > 0;
    }
  }