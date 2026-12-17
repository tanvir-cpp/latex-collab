import type { DataSourceOptions } from 'typeorm';
import { entities } from './entities.js';

export function databaseOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities,
    migrations: [`${import.meta.dirname}/migrations/*.js`],
    synchronize: false,
    uuidExtension: 'pgcrypto',
    installExtensions: false,
  };
}
