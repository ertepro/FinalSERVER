import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/database.js';
import { config } from './config/index.js';

const { httpServer } = createApp();

connectDB().then(() => {
  httpServer.listen(config.port, () => {
    console.log(`🚀 BildyApp API running on port ${config.port}`);
    console.log(`📖 Swagger docs: http://localhost:${config.port}/api-docs`);
  });
});
