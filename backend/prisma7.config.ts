import { defineConfig } from 'prisma/config';
import { settings } from './src/config/settings.js';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: settings.DATABASE_URL,
  },
});
