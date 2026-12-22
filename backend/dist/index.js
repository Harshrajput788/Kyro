import "dotenv/config";
import { serve } from '@hono/node-server';
import app from './app.js';
import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
const startServer = async () => {
    try {
        await connectDatabase();
        serve({
            fetch: app.fetch,
            port: env.PORT
        }, (info) => {
            console.log(`Server running on port ${info.port}`);
        });
    }
    catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
};
startServer();
//# sourceMappingURL=index.js.map