import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const { JWT_ACCESS_SECRET: access, JWT_REFRESH_SECRET: refresh } = process.env;
  if (!access || !refresh || access.length < 32 || refresh.length < 32 || access === refresh) {
    throw new Error('Set two different JWT secrets (32+ characters each) in .env');
  }

  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  await app.listen(process.env.PORT || 3000);
}
bootstrap();
