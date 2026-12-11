import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Catch, PayloadTooLargeException } from '@nestjs/common';
@Catch(PayloadTooLargeException)
class UploadLimit {
  catch(error, host) {
    const message = 'Ukuran file maksimal 2 MB.';
    host
      .switchToHttp()
      .getResponse()
      .status(422)
      .json({ message, errors: { foto: [message] } });
  }
}
async function bootstrap() {
  if (!process.env.JWT_SECRET?.trim())
    throw Error('Jalankan npm run setup untuk membuat JWT_SECRET.');
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new UploadLimit());
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });
  await app.listen(Number(process.env.PORT || 3000));
}
bootstrap();
