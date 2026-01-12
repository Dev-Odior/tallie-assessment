import Redis, { RedisOptions } from 'ioredis';
import serverConfig from '../config/server.config';
import { logger } from '../config';
import { RedisOption } from '../interfaces/generic/common.interface';

class RedisClient {
  private client: Redis;

  private _isConnected = false;

  private readonly defaultTTL = 21600; // I'm using 6 hours in seconds

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    this.client = new Redis(serverConfig.redis.url);
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.client.on('connect', () => {
      this._isConnected = true;
      logger.info('Connection established to Redis.');
    });

    this.client.on('ready', () => {
      logger.info('Redis client ready and accepting commands');
    });

    this.client.on('error', (error) => {
      this._isConnected = false;
      logger.error(error, 'Redis error');
    });

    this.client.on('close', () => {
      this._isConnected = false;
      logger.warn('Redis connection closed');
    });

    this.client.on('reconnecting', () => {
      logger.info('Attempting to reconnect to Redis...');
    });
  }

  public async setValue<T>(
    option: RedisOption,
    id: number | string,
    value: T,
    expireIn?: number,
  ): Promise<boolean> {
    try {
      const key = this.getKey(option, id);
      const ttl = expireIn || this.defaultTTL;
      const serializedValue = JSON.stringify(value);

      await this.client.setex(key, ttl, serializedValue);
      return true;
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : error,
        `Error in RedisClient setValue method for ${option}-${id}:`,
      );
      return false;
    }
  }

  public async getValue<T = any>(
    option: RedisOption,
    id: number | string,
  ): Promise<T | null> {
    try {
      const key = this.getKey(option, id);
      const result = await this.client.get(key);

      return result ? JSON.parse(result) : null;
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : error,
        `Error in RedisClient getValue method for ${option}-${id}`,
      );
      return null;
    }
  }

  public async delete(
    option: RedisOption,
    id: number | string,
  ): Promise<boolean> {
    try {
      const key = this.getKey(option, id);
      const result = await this.client.del(key);

      return result > 0;
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : error,
        `Error in RedisClient delete method for ${option}-${id}`,
      );
      return false;
    }
  }

  public async deleteByPattern(pattern: string): Promise<number> {
    try {
      const keys = await this.client.keys(pattern);

      if (keys.length === 0) {
        return 0;
      }

      return await this.client.del(...keys);
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : error,
        `::Error in RedisClient deleteByPattern method for ${pattern}`,
      );
      return 0;
    }
  }

  public async exists(
    option: RedisOption,
    id: number | string,
  ): Promise<boolean> {
    try {
      const key = this.getKey(option, id);
      const result = await this.client.exists(key);

      return result === 1;
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : error,
        `::Error in RedisClient exists method for ${option}-${id}`,
      );
      return false;
    }
  }

  public async setMany<T>(
    items: Array<{
      option: RedisOption;
      id: number | string;
      value: T;
      expireIn?: number;
    }>,
  ): Promise<boolean> {
    try {
      const pipeline = this.client.pipeline();

      for (const item of items) {
        const key = this.getKey(item.option, item.id);
        const ttl = item.expireIn || this.defaultTTL;

        pipeline.setex(key, ttl, JSON.stringify(item.value));
      }

      await pipeline.exec();
      return true;
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : error,
        `::Error in RedisClient setMany method`,
      );
      return false;
    }
  }

  public async getTTL(
    option: RedisOption,
    id: number | string,
  ): Promise<number> {
    try {
      const key = this.getKey(option, id);
      return await this.client.ttl(key);
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : error,
        `::Error in RedisClient getTTL method for ${option}-${id}`,
      );
      return -2;
    }
  }

  public async extendTTL(
    option: RedisOption,
    id: number | string,
    additionalSeconds: number,
  ): Promise<boolean> {
    try {
      const key = this.getKey(option, id);
      const exists = await this.client.exists(key);

      if (exists) {
        await this.client.expire(key, additionalSeconds);
        return true;
      }

      return false;
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : error,
        `::Error in RedisClient extendTTL method for ${option}-${id}`,
      );
      return false;
    }
  }

  public async healthCheck(): Promise<{ status: string; latency?: number }> {
    try {
      const start = Date.now();
      const ping = await this.client.ping();
      const latency = Date.now() - start;

      return {
        status: ping === 'PONG' ? 'healthy' : 'degraded',
        latency,
      };
    } catch (error) {
      logger.error(error, 'Redis health check failed');
      return { status: 'unhealthy' };
    }
  }

  public isConnected(): boolean {
    return this._isConnected;
  }

  private getKey(option: RedisOption, id: number | string): string {
    return `${option}-${id}`;
  }

  public getClient(): Redis {
    return this.client;
  }

  public async shutdown(): Promise<void> {
    try {
      await this.client.quit();
      logger.info('Redis connection closed gracefully');
    } catch (error) {
      logger.error(error, 'Error during Redis shutdown:');
      this.client.disconnect();
    }
  }
}

const redisClient = new RedisClient();
export default redisClient;
