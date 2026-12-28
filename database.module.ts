import { Global, Injectable, Logger, Module, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  readonly pool: Pool;

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is required');
    this.pool = new Pool({
      connectionString,
      max: Number(process.env.DB_POOL_MAX || 10),
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      keepAlive: true,
      // Supabase hosted Postgres requires TLS. Do not disable certificate checks.
      ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: true },
      application_name: 'pathfinder-api',
    });
    this.pool.on('error', (error) => this.logger.error('Unexpected idle PostgreSQL client error', error.stack));
  }

  query<T = any>(sql: string, values: any[] = []) {
    return this.pool.query<T>(sql, values);
  }

  async withUser<T>(userId: string | null, fn: (client: PoolClient) => Promise<T>, actorRole = 'member'): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.user_id',$1,true), set_config('app.actor_role',$2,true)", [userId || '', actorRole]);
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}

@Global()
@Module({ providers: [DatabaseService], exports: [DatabaseService] })
export class DatabaseModule {}
