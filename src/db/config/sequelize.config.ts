import { Dialect } from 'sequelize';
import serverConfig from '../../config/server.config';

interface DbConfig {
  use_env_variable?: string;
  url?: string;
  dialect: Dialect;
  seederStorage: string;
  dialectOptions?: { ssl?: { require: boolean } };
}

interface Config {
  development: DbConfig;
  staging: DbConfig;
  production: DbConfig;
}

const config: Config = {
  development: {
    url: serverConfig.db.uri,
    dialect: 'mysql',
    seederStorage: 'sequelize',
    dialectOptions: { ssl: { require: true } },
  },
  staging: {
    url: serverConfig.db.uri,
    dialect: 'mysql',
    seederStorage: 'sequelize',
    dialectOptions: { ssl: { require: true } },
  },
  production: {
    url: serverConfig.db.uri,
    dialect: 'mysql',
    seederStorage: 'sequelize',
    dialectOptions: { ssl: { require: true } },
  },
};

// For Sequelize CLI compatibility
// This is needed because sequelize-cli expects separate connection parameters
module.exports = config;

// For programmatic usage in TypeScript
export default config;
