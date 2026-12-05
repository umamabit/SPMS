import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/main';

export async function createApp(): Promise<INestApplication> {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = mod.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

export async function login(app: INestApplication, email: string, password: string): Promise<string> {
  const r = await request(app.getHttpServer()).post('/api/auth/login').send({ email, password }).expect(200);
  return r.body.token;
}

export const ADMIN = ['admin@spms.local', 'Admin@123'] as const;
export const CASHIER = ['cashier@spms.local', 'Cashier@123'] as const;
