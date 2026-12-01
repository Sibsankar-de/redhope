import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { settings } from './config/settings.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.listen(settings.PORT);
}
await bootstrap();
