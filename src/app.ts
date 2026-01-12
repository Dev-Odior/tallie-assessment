import express, { Application, Request, Response } from 'express';
import { Server as HttpServer } from 'http';
import compression from 'compression';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import serverConfig from './config/server.config';
import { ServerEnvOptions } from './config/constants';
import db from './db';

import systemMiddleware from './middlewares/system.middleware';
import routes from './routes';
import { logger } from './config/log.config';
import { registerAllListeners } from './listeners';

class Server {
  public app: Application;
  public server: HttpServer | null = null;
  protected port: number;
  private corsOptions: cors.CorsOptions;
  private isShuttingDown = false;

  constructor() {
    this.app = express();
    this.port = serverConfig.server.port;
    this.corsOptions = this.buildCorsOptions();

    this.configureMiddlewares();
    this.configureRoutes();
    this.jobs();
    this.configureErrorHandling();
    this.configureGracefulShutdown();
  }

  public async initializeDb(): Promise<void> {
    try {
      await db.connect();
      logger.info('Database connected');
    } catch (error) {
      logger.error(error as Error, 'Failed to connect to database');
      throw error;
    }
  }

  private buildCorsOptions(): cors.CorsOptions {
    const rawOrigins =
      serverConfig.cors.allowedOrigins?.map((o) => o.trim()) ?? [];

    const exactOrigins = rawOrigins.filter(
      (o) => !o.includes('*') && o !== '*',
    );

    const wildcardOrigins = rawOrigins
      .filter((o) => o.includes('*') && o !== '*')
      .map((pattern) => {
        const regexStr = pattern
          .replace(/\./g, '\\.')
          .replace(/\*/g, '([a-z0-9-]+)');
        return new RegExp(`^${regexStr}$`);
      });

    const allowAll =
      rawOrigins.includes('*') &&
      serverConfig.node.env === ServerEnvOptions.DEVELOPMENT;

    return {
      origin: (origin, callback) => {
        if (!origin || allowAll) return callback(null, true);

        const hostname = new URL(origin).hostname;

        if (
          exactOrigins.includes(origin) ||
          wildcardOrigins.some((regex) => regex.test(hostname))
        ) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
    };
  }

  private async jobs(): Promise<void> {}

  private configureMiddlewares(): void {
    this.app.set('trust proxy', 1);

    this.app.use(compression({ level: 6, threshold: 1024 }));

    this.app.use(
      serverConfig.node.env === ServerEnvOptions.PRODUCTION
        ? cors(this.corsOptions)
        : cors(),
    );

    this.app.use(express.json({ limit: '5mb' }));
    this.app.use(express.urlencoded({ limit: '5mb', extended: true }));

    this.app.use(
      helmet({
        contentSecurityPolicy:
          serverConfig.node.env === ServerEnvOptions.PRODUCTION,
        crossOriginEmbedderPolicy:
          serverConfig.node.env === ServerEnvOptions.PRODUCTION,
      }),
    );

    this.app.use(
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 100,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (_req: Request, res: Response) => {
          res.status(429).json({
            message:
              'Too many requests from this IP, please try again in 15 minutes',
          });
        },
      }),
    );

    this.app.use(systemMiddleware.requestLogger);
  }

  private configureRoutes(): void {
    this.app.get('/health', (_req, res) => {
      res.status(db.isConnected() ? 200 : 503).json({
        uptime: process.uptime(),
        status: 'ok',
        timestamp: new Date().toISOString(),
        db: db.isConnected() ? 'connected' : 'disconnected',
      });
    });

    this.app.use('/', routes);
  }

  private configureErrorHandling(): void {
    this.app.use(systemMiddleware.errorHandler);

    this.app.use((req, res) => {
      res.status(404).json({
        message: `Route not found: ${req.method} ${req.url}`,
      });
    });
  }

  private configureGracefulShutdown(): void {
    const signals: NodeJS.Signals[] = [
      'SIGINT',
      'SIGTERM',
      'SIGUSR1',
      'SIGUSR2',
    ];

    signals.forEach((signal) => {
      process.on(signal, async () => {
        if (this.isShuttingDown) return;
        this.isShuttingDown = true;

        logger.info({ signal }, 'Starting graceful shutdown');

        try {
          await this.shutDown();
        } catch (error) {
          logger.error(error as Error, 'Shutdown failed');
          process.exit(1);
        }
      });
    });

    process.on('uncaughtException', (error) => {
      logger.error(error, 'Uncaught exception');
      this.shutDown().catch(() => process.exit(1));
    });

    process.on('unhandledRejection', (reason) => {
      logger.error({ reason }, 'Unhandled promise rejection');
    });
  }

  public async start(): Promise<void> {
    try {
      await this.initializeDb();

      registerAllListeners();

      this.server = this.app.listen(this.port);

      this.server.on('listening', () => {
        logger.info(
          `Server running on http://localhost:${this.port} (${serverConfig.node.env})`,
        );
      });

      this.server.on('error', (error) => {
        logger.error(error, 'HTTP server error');
        throw error;
      });
    } catch (error) {
      logger.error(error as Error, 'Failed to start server');
      await this.shutDown();
      throw error;
    }
  }

  public async shutDown(): Promise<void> {
    logger.info('Shutting down server');

    if (this.server) {
      await new Promise<void>((resolve, reject) => {
        this.server!.close((err) => {
          if (err) return reject(err);
          logger.info('HTTP server closed');
          resolve();
        });
      });
    }

    if (db.isConnected()) {
      await db.disconnect();
      logger.info('Database disconnected');
    }
  }
}

const server = new Server();
server.start().catch(() => process.exit(1));
