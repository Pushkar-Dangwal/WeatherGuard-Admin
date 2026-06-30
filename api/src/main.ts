import './load-env';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import session from 'express-session';
import passport from 'passport';
import MongoStore from 'connect-mongo';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const frontendUrl = config.get<string>(
    'FRONTEND_URL',
    'http://localhost:5173',
  );
  app.enableCors({
    origin: frontendUrl,
    credentials: true,
  });

  const mongoUri =
    config.get<string>('MONGODB_URI') ??
    'mongodb://localhost:27017/weatherguard';
  const sessionSecret = config.get<string>(
    'SESSION_SECRET',
    'dev-secret-change-me',
  );
  const isProduction = config.get<string>('NODE_ENV') === 'production';

  app.use(
    session({
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ mongoUrl: mongoUri }),
      name: 'connect.sid',
      cookie: {
        httpOnly: true,
        path: '/',
        // Dev uses Vite proxy (same-origin on :5173) — Secure cookies are rejected on http://
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
        maxAge: 1000 * 60 * 60 * 24 * 7,
      },
    }),
  );

  app.use(passport.initialize());
  app.use(passport.session());

  const port = config.get<number>('PORT', 3000);
  await app.listen(port);
}
void bootstrap();
