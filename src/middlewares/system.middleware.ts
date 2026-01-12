import { Request, Response, NextFunction } from 'express';
import Joi, { ValidationError, ValidationResult } from 'joi';
import {
  DatabaseError,
  ForeignKeyConstraintError,
  UniqueConstraintError,
} from 'sequelize';
import morgan from 'morgan';

import serverConfig from '../config/server.config';
import { ServerEnvOptions } from '../config/constants';
import { BadRequestError, SystemError } from '../errors';

import { logger } from '../config';
import { ReqQueryOptions } from '../interfaces/generic/common.interface';
import { pinoHttp } from 'pino-http';

/**
 * Middleware error response interface
 */
interface ErrorResponse {
  message: string;
  code?: number;
  data?: Record<string, unknown>;
  trace?: string;
  method?: string;
  path?: string;
}

class SystemMiddlewares {
  public errorHandler(
    error: Error | SystemError | ValidationError,
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    const { ip, method, path, headers } = req;

    const isProduction = serverConfig.node.env === ServerEnvOptions.PRODUCTION;

    // Log all errors with details
    logger.error(
      error instanceof Error
        ? {
            stack: error.stack,
            name: error.name,
          }
        : error,
      `[${headers['user-agent']} ${ip} ${method} ${path}] ${error.message}`,
    );

    // If headers already sent, delegate to Express's default error handler
    if (res.headersSent) {
      return next(error);
    }

    const response: ErrorResponse = {
      message: error.message || 'An unexpected error occurred',
    };

    // Handle Joi validation errors
    if (error instanceof Joi.ValidationError) {
      res.status(400).json({
        message: 'Validation error',
        code: 400,
        data: {
          errors: error.details.map((detail) => ({
            field: detail.context?.key,
            message: detail.message.replace(/['"]/g, ''),
          })),
        },
      });
      return;
    }

    // Handle generic server errors
    let statusCode = isProduction ? 500 : 500;

    // Handle database errors
    if (
      error instanceof SyntaxError ||
      error instanceof UniqueConstraintError ||
      error instanceof DatabaseError ||
      error instanceof ForeignKeyConstraintError
    ) {
      // Set status code to 400 for database errors
      statusCode = 400;
      response.code = 400;

      // Sanitize database errors when not in production
      if (!isProduction) {
        if (error instanceof UniqueConstraintError) {
          response.message = 'This record already exists.';
        } else if (error instanceof ForeignKeyConstraintError) {
          response.message =
            'Referenced record does not exist or cannot be modified.';
        } else {
          response.message = 'Invalid database operation.';
        }
      }
    }

    // Handle SystemError with specific status codes
    if ('code' in error && typeof error.code === 'number') {
      const systemError = error as SystemError;

      response.code = systemError.code;
      statusCode = systemError.code;

      if (systemError.details) {
        response.data = systemError.details;
      }

      // Only add debug information in non-production environments
      if (!isProduction) {
        response.trace = error.stack;
        response.method = method;
        response.path = path;
      }

      const errorCode =
        systemError.code > 99 && systemError.code < 1000
          ? systemError.code
          : 500;

      res.status(errorCode).json(response);
      return;
    }

    if (isProduction) {
      response.message =
        'An unexpected error occurred. Please try again later.';
    } else {
      response.trace = error.stack;
      response.method = method;
      response.path = path;
    }

    res.status(statusCode).json(response);
    return;
  }

  public requestLogger = pinoHttp({
    logger,

    autoLogging: {
      ignore: (req) =>
        req.url === '/health' ||
        req.url === '/favicon.ico' ||
        req.url?.startsWith('/static'),
    },

    customLogLevel: (_req, res, err) => {
      if (err || res.statusCode >= 500) return 'error';
      if (res.statusCode >= 400) return 'warn';
      return 'info';
    },

    customSuccessMessage: (req, res) =>
      `${req.method} ${req.url} ${res.statusCode}`,

    customErrorMessage: (req, res, err) =>
      `${req.method} ${req.url} ${res.statusCode} - ${err.message}`,
  });

  /**
   * query parameter formatting with validation and typing
   */
  public formatRequestQuery(req: Request, res: Response, next: NextFunction) {
    try {
      const { query } = req;

      // Define validation schema for common query parameters
      const querySchema = Joi.object<ReqQueryOptions>({
        limit: Joi.number().integer().min(1).max(500).default(10),
        offset: Joi.number().integer().min(0).default(0),
        search: Joi.string().trim().allow(''),
        type: Joi.string().trim().allow(''),
        sortBy: Joi.string().trim(),
        sortOrder: Joi.string()
          .valid('ASC', 'DESC', 'asc', 'desc')
          .default('ASC'),
        countryId: Joi.number().integer().min(1).optional(),
        stateId: Joi.number().integer().min(1).optional(),
        year: Joi.number()
          .integer()
          .min(1900)
          .max(new Date().getFullYear())
          .optional(),
        currency: Joi.string().trim().optional(),
      }).unknown(true);

      // Validate and convert query parameters
      const { error, value } = querySchema.validate(query, {
        abortEarly: false,
        stripUnknown: false,
        convert: true,
      });

      if (error) {
        return next(error);
      }

      // Normalize sort order to uppercase
      if (value.sortOrder) {
        value.sortOrder = value.sortOrder.toUpperCase() as 'ASC' | 'DESC';
      }

      // Assign the sanitized query parameters
      req.queryOpts = value;

      return next();
    } catch (error) {
      logger.error(error, 'Error formatting query parameters');
      next(error);
    }
  }

  /**
   * Validate request body using provided Joi schema
   * @param validator Function that returns Joi validation result
   */
  public validateRequestBody = (
    validator: (req: Request) => ValidationResult,
  ): ((req: Request, res: Response, next: NextFunction) => void) => {
    return (req: Request, res: Response, next: NextFunction): void => {
      try {
        if (!req.query) {
          if (!req.body) {
            throw new BadRequestError('Request body is required.');
          }
        }

        const { error, value } = validator(req);

        if (error) throw error;

        // Replace request body with validated data
        req.body = value;
        next();
      } catch (error) {
        next(error);
      }
    };
  };

  formatRequestParamId(param: string) {
    return (req: Request, _res: Response, next: NextFunction) => {
      try {
        const { params, paramIds } = req;

        req.paramIds = { ...paramIds };

        const paramId = Number(params[param]);
        if (!params[param] || isNaN(paramId))
          throw new BadRequestError(`Invalid parameter ${param}`);

        req.paramIds[`${param}`] = Number(params[param]);

        return next();
      } catch (error) {
        logger.debug(
          `Error in system middleware validate request param Id: ${JSON.stringify(error)}`,
        );
        next(error);
      }
    };
  }
}

export default new SystemMiddlewares();
