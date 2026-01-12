import { config } from 'dotenv';
import Joi from 'joi';
import { DebugOptions, ServerEnvOptions } from './constants';

config();

interface IServerConfig {
  node: {
    env: ServerEnvOptions;
    service: string;
    version: string;
  };
  server: {
    port: number;
    baseUrl?: string;
  };
  cors: {
    allowedOrigins: string[];
  };
  db: {
    syncDb?: boolean;
    runMigration?: boolean;
    uri: string;
  };
  redis: {
    url: string;
  };
}

const envVarsSchema = Joi.object()
  .keys({
    NODE_ENV: Joi.string()
      .default(ServerEnvOptions.DEVELOPMENT)
      .valid(...Object.values(ServerEnvOptions)),
    PORT: Joi.number().default(3300),
    DEBUG_MODE: Joi.string()
      .default(DebugOptions.DEVELOPMENT)
      .valid(...Object.values(DebugOptions)),
    ALLOWED_ORIGINS: Joi.string()
      .default('*')
      .custom((value, helpers) => {
        // format string into an array of string
        const parts = value.split(',');
        if (parts.length === 0) {
          return helpers.error('any.invalid');
        }
        return parts;
      }),
    SYNC_DB: Joi.string().default('false'),
    RUN_DEFAULT_DATA_MIGRATION: Joi.string().default('false'),
    DB_URI: Joi.string().required(),
    REDIS_URL: Joi.string().required(),
  })
  .unknown();

const { value: envVars, error } = envVarsSchema
  .prefs({ errors: { label: 'key' }, convert: true })
  .validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

const serverConfig: IServerConfig = Object.freeze({
  node: {
    env: envVars.NODE_ENV,
    service: envVars.npm_package_name,
    version: envVars.npm_package_version,
  },
  server: {
    port: envVars.PORT,
    baseUrl: envVars.BASE_URL,
  },
  cors: {
    allowedOrigins: envVars.ALLOWED_ORIGINS,
  },
  db: {
    syncDb: envVars.SYNC_DB === 'true',
    uri: envVars.DB_URI,
    runMigration: envVars.RUN_DEFAULT_DATA_MIGRATION === 'true',
  },
  redis: {
    url: envVars.REDIS_URL,
  },
});

export default serverConfig;
