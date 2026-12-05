import './serverless-env';
import './env';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import serverless from 'serverless-http';
import { AppModule } from './app.module';
import { configureApp } from './main';
import { toAppPath } from './serverless-path';

/**
 * The same NestJS app as `npm run start:dev`, packaged as a Netlify Function (AWS Lambda).
 * The app is created on the first request and reused while the function stays warm.
 */
type LambdaHandler = (event: Record<string, unknown>, context: Record<string, unknown>) => Promise<unknown>;

let handlerPromise: Promise<LambdaHandler> | undefined;

async function createHandler(): Promise<LambdaHandler> {
  const server = express();
  const app = await NestFactory.create(AppModule, new ExpressAdapter(server), { logger: ['error', 'warn'] });
  configureApp(app);
  await app.init();
  return serverless(server, {
    // serverless-http hands over the raw body bytes and marks the request "complete", so Express's
    // JSON parser would skip it. Parse JSON here; for uploads, clear req.body so multer streams the file.
    request: (req: { body?: unknown; _body?: boolean; headers: Record<string, string | undefined> }) => {
      const raw = req.body;
      delete req.body;
      if (!/^application\/json/i.test(req.headers['content-type'] ?? '')) return;
      const text = Buffer.isBuffer(raw) ? raw.toString('utf8') : typeof raw === 'string' ? raw : '';
      try {
        req.body = text ? JSON.parse(text) : {};
      } catch {
        req.body = {}; // malformed JSON → the DTO validation answers 400
      }
      req._body = true; // tell Express's body parser it's done
    },
    // Responses that must reach the browser byte-for-byte (receipts, report exports, import template).
    binary: ['application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/octet-stream'],
  }) as unknown as LambdaHandler;
}

export const handler = async (event: Record<string, unknown>, context: Record<string, unknown>) => {
  // Don't wait for open handles (DB pool, timers) before returning the response.
  context.callbackWaitsForEmptyEventLoop = false;
  for (const key of ['path', 'rawPath'] as const) if (typeof event[key] === 'string') event[key] = toAppPath(event[key] as string);
  handlerPromise ??= createHandler();
  return (await handlerPromise)(event, context);
};
