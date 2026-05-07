import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import helmet from 'helmet';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import jwt from 'jsonwebtoken';

import { swaggerSpec } from './config/swagger.js';
import { config } from './config/index.js';
import { globalLimiter } from './middleware/rate-limit.js';
import { sanitize } from './middleware/sanitize.js';
import { errorHandler } from './middleware/error-handler.js';
import routes from './routes/index.js';
import { AppError } from './utils/AppError.js';

export const createApp = () => {
  const app = express();
  const httpServer = createServer(app);

  // ─── Socket.IO ───────────────────────────────────────────────────────────
  const io = new SocketIOServer(httpServer, {
    cors: { origin: config.clientUrl, methods: ['GET', 'POST'] },
  });

  // JWT auth for WebSocket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error'));
    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Client joins company room
    socket.on('join:company', (companyId) => {
      socket.join(companyId);
      console.log(`Socket ${socket.id} joined company room: ${companyId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  // ─── Express middleware ───────────────────────────────────────────────────
  app.use(helmet());
  app.use(cors({ origin: config.clientUrl }));
  app.use(express.json({ limit: '10mb' })); // allow base64 images
  app.use(express.urlencoded({ extended: true }));
  app.use(sanitize);
  app.use(globalLimiter);

  // Attach io to every request
  app.use((req, _res, next) => {
    req.io = io;
    next();
  });

  // ─── Swagger ─────────────────────────────────────────────────────────────
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get('/api-docs.json', (_req, res) => res.json(swaggerSpec));

  // ─── API Routes ──────────────────────────────────────────────────────────
  app.use('/api', routes);

  // ─── 404 handler ─────────────────────────────────────────────────────────
  app.use((req, _res, next) => {
    next(new AppError(`Route ${req.originalUrl} not found`, 404));
  });

  // ─── Global error handler ────────────────────────────────────────────────
  app.use(errorHandler);

  return { app, httpServer, io };
};
