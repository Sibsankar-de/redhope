import { defineConfig } from 'prisma/config';
import { settings } from './src/config/settings.js';

export default defineConfig({
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: settings.DATABASE_URL,
  },
});
