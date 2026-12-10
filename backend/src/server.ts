import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { loadConfig } from './config';
import { buildDependencies } from './container';

const config = loadConfig();
const prisma = new PrismaClient();
const app = createApp(buildDependencies(prisma, config), config);

app.listen(config.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
});
