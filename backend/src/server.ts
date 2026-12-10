import { createApp } from './app';
import { loadConfig } from './config';
import { buildDependencies } from './container';
import { createPrismaClient } from './db';

const config = loadConfig();
const prisma = createPrismaClient();
const app = createApp(buildDependencies(prisma, config), config);

app.listen(config.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
});
