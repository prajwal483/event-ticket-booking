import express from 'express';
import { createApp } from './src/app';
import { loadConfig } from './src/config';
import { buildDependencies } from './src/container';
import { createPrismaClient } from './src/db';

// Vercel detects this root entry; reuse one client for each warm function instance.
const config = loadConfig();
const prisma = createPrismaClient();
const app: express.Express = createApp(buildDependencies(prisma, config), config);
export default app;
