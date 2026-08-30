import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { loadEnvironment } from './config/environment';

async function bootstrap(): Promise<void> {
  const environment = loadEnvironment();
  const app = await NestFactory.create(AppModule);
  const allowedOrigins = (
    process.env.WEB_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173'
  ).split(',');

  app.enableCors({ origin: allowedOrigins });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('PiraFood Foundation API')
    .setDescription('API de disponibilidade da fundacao tecnica do PiraFood.')
    .setVersion('0.1.0')
    .build();
  SwaggerModule.setup('api-docs', app, SwaggerModule.createDocument(app, swaggerConfig));

  await app.listen(environment.port);
}

void bootstrap();
