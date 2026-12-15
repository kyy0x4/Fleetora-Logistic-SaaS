import { Global, Injectable, Module, ServiceUnavailableException, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, types } from 'pg';

// DATE (oid 1082) dibiarkan sebagai string 'YYYY-MM-DD' agar tidak bergeser
// satu hari akibat konversi timezone lokal oleh parser bawaan driver.
types.setTypeParser(1082, (value: string) => value);

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool | null;

  constructor(configService: ConfigService) {
    const connectionString = configService.get<string>('DATABASE_URL');
    this.pool = connectionString
      ? new Pool({ connectionString, max: 5, idleTimeoutMillis: 30_000 })
      : null;
    // Cegah crash proses bila koneksi idle pool terputus di tengah jalan.
    this.pool?.on('error', () => undefined);
  }

  get isConfigured(): boolean {
    return this.pool !== null;
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    if (!this.pool) {
      throw new ServiceUnavailableException('DATABASE_URL belum diatur di apps/api/.env');
    }
    const result = await this.pool.query(sql, params as never[]);
    return result.rows as T[];
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }
}

@Global()
@Module({
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
