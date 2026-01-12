import { Sequelize, Options, QueryTypes } from 'sequelize';
import { init as initModels } from './models';
import serverConfig from '../config/server.config';
import { ServerEnvOptions } from '../config/constants';
import defaults from './defaults';
import { logger } from '../config';

class DB {
  public sequelize: Sequelize;

  private connectionRetries = 0;

  private maxRetries = 5;

  private retryInterval = 5000; // I'm setting retry 5 seconds

  constructor(private readonly DefaultData = defaults) {}

  /**
   *
   * @returns {Sequelize} Sequelize instance
   * @description Connects to the database using Sequelize ORM and initializes models.
   */
  async connect(): Promise<Sequelize> {
    try {
      const options: Options = {
        logging: [ServerEnvOptions.DEVELOPMENT].includes(serverConfig.node.env)
          ? (msg: string) => logger.info(msg)
          : (sql: string, timing: number) => logger.debug(sql),
        dialect: 'postgres',
        ssl: true,
        dialectOptions: { ssl: { require: true } },
        pool: {
          max: 10, // Maximum number of connections in pool
          min: 2, // Keep at least some connections ready for faster response
          acquire: 30000, // Maximum time (ms) that pool will try to get connection before throwing error
          idle: 10000, // Maximum time (ms) that a connection can be idle before being released
          evict: 1000, // Frequency to check for idle connections
        },
        define: {
          timestamps: true,
        },
        benchmark: serverConfig.node.env === ServerEnvOptions.DEVELOPMENT,
        retry: {
          max: 3,
          match: [
            /Deadlock/i,
            /Lock wait timeout/i,
            /SequelizeConnectionError/i,
            /SequelizeConnectionRefusedError/i,
          ],
        },
      };

      this.sequelize = new Sequelize(serverConfig.db.uri, options);
      await this._attemptConnection();

      initModels(this.sequelize);

      // Sync only in development //
      if (
        serverConfig.node.env === ServerEnvOptions.DEVELOPMENT &&
        serverConfig.db.syncDb
      ) {
        // TODO: CHANGE THIS LATER
        // await this.sequelize.sync({ alter: true });

        // WARNING: VERY VERY DANGEROUS
        // await this.sequelize.sync({ force: true });
        logger.info('Database synchronized (development mode).');
      }

      // This is in the case of default migrations
      if (serverConfig.db.runMigration) {
        // await this.DefaultData.runDataMigration();
        logger.info('default data migration completed.');
      }

      // In production, we assume the database schema is managed externally
      logger.info('Database connection established successfully.');

      return this.sequelize;
    } catch (error) {
      logger.error(error, 'Failed to connect to database:');
      throw error;
    }
  }

  private async _attemptConnection() {
    try {
      await this.sequelize.authenticate();
      this.connectionRetries = 0; // Reset retry counter on success
    } catch (error) {
      if (this.connectionRetries < this.maxRetries) {
        this.connectionRetries++;
        const backoffTime =
          this.retryInterval * Math.pow(1.5, this.connectionRetries - 1); // Exponential backoff

        logger.warn(
          { error: error.message },
          `Connection attempt ${this.connectionRetries} failed. Retrying in ${backoffTime / 1000}s...`,
        );

        // Wait and retry with exponential backoff
        await new Promise((resolve) => setTimeout(resolve, backoffTime));
        return this._attemptConnection();
      }
      throw error;
    }
  }

  /**
   * Checks if database connection is active
   * @returns {boolean} Connection status
   * @description Returns true if the database connection is established and active.
   */
  public isConnected(): boolean {
    if (!this.sequelize) {
      return false;
    }

    return true;
  }

  /**
   * Closes the database connection
   * @returns {Promise<void>} Promise that resolves when the connection is closed
   * @description Closes the database connection and logs the status.
   */
  public async disconnect(): Promise<void> {
    logger.info('Closing database connection...');
    if (this.sequelize) {
      try {
        await this.sequelize.close();
        logger.info('Database connection closed successfully.');
      } catch (error) {
        logger.error(error, 'Error closing database connection:');
      }
    }
  }

  /**
   * Checks database connection health
   * @returns {Promise<{isHealthy: boolean, message: string}>} Health status
   */
  public async checkHealth(): Promise<{ isHealthy: boolean; message: string }> {
    try {
      if (!this.sequelize) {
        return {
          isHealthy: false,
          message: 'Database connection not initialized.',
        };
      }

      // Check connection with simple query
      await this.sequelize.query('SELECT 1', {
        type: QueryTypes.SELECT,
        raw: true,
      });

      return {
        isHealthy: true,
        message: 'Database connection is healthy',
      };
    } catch (error) {
      logger.error(error, 'Database health check failed:');
      return {
        isHealthy: false,
        message: `Database health check failed: ${error.message}`,
      };
    }
  }
}

export default new DB();
