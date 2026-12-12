import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const esProduccion = process.env.NODE_ENV === 'production';

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,                          // siempre: borra campos de más
      forbidNonWhitelisted: !esProduccion,      // solo en desarrollo: avisa con 400
    }),
  );

  if (!esProduccion) {                          // Swagger solo en desarrollo
    const config = new DocumentBuilder()
      .setTitle('API Usuarios')
      .setVersion('1.0')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api', app, document);
  }

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();