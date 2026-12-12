import "dotenv/config";
import { serve } from '@hono/node-server'
import app from './app.js'
import {prisma} from "./config/db.js"

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    
    serve({
      fetch: app.fetch,
      port: PORT,
    }, (info) => {
      console.log(`Server running on port ${info.port}`);
    });

  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

startServer();
