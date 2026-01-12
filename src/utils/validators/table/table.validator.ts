import Joi, { ValidationResult } from 'joi';
import { Request } from 'express';
import BaseValidatorUtil from '../base.validator';
import {
  CreateTableDTO,
  UpdateTableDTO,
  GetAvailableTablesDTO,
} from '../../../interfaces/dtos/table';

class TableValidatorUtil extends BaseValidatorUtil {
  public create = (req: Request): ValidationResult => {
    const schema = Joi.object<CreateTableDTO>({
      restaurantId: Joi.number()
        .integer()
        .positive()
        .required()
        .label('Restaurant ID')
        .messages({
          'number.base': 'Restaurant ID must be a number',
          'number.integer': 'Restaurant ID must be an integer',
          'number.positive': 'Restaurant ID must be positive',
          'any.required': 'Restaurant ID is required',
        }),
      capacity: Joi.number()
        .integer()
        .min(1)
        .max(50)
        .required()
        .label('Capacity')
        .messages({
          'number.base': 'Capacity must be a number',
          'number.integer': 'Capacity must be an integer',
          'number.min': 'Capacity must be at least 1',
          'number.max': 'Capacity cannot exceed 50',
          'any.required': 'Capacity is required',
        }),
    });

    return schema.validate(req.body, { abortEarly: false });
  };

  public update = (req: Request): ValidationResult => {
    const schema = Joi.object<UpdateTableDTO>({
      restaurantId: Joi.number()
        .integer()
        .positive()
        .required()
        .label('Restaurant ID')
        .messages({
          'number.base': 'Restaurant ID must be a number',
          'number.integer': 'Restaurant ID must be an integer',
          'number.positive': 'Restaurant ID must be positive',
          'any.required': 'Restaurant ID is required',
        }),
      capacity: Joi.number()
        .integer()
        .min(1)
        .max(50)
        .required()
        .label('Capacity')
        .messages({
          'number.base': 'Capacity must be a number',
          'number.integer': 'Capacity must be an integer',
          'number.min': 'Capacity must be at least 1',
          'number.max': 'Capacity cannot exceed 50',
        }),
    });

    return schema.validate(req.body, { abortEarly: false });
  };

  public getAvailableTables = (req: Request): ValidationResult => {
    const schema = Joi.object<GetAvailableTablesDTO>({
      partySize: Joi.number()
        .integer()
        .min(1)
        .max(50)
        .required()
        .label('Party Size')
        .messages({
          'number.base': 'Party size must be a number',
          'number.integer': 'Party size must be an integer',
          'number.min': 'Party size must be at least 1',
          'number.max': 'Party size cannot exceed 50',
          'any.required': 'Party size is required',
        }),

      reservationDateWithTime: Joi.date()
        .required()
        .label('Reservation Date & Time')
        .messages({
          'date.base': 'Reservation date and time must be a valid date',
          'any.required': 'Reservation date and time is required',
        }),

      durationMinutes: Joi.number()
        .integer()
        .min(30)
        .max(480)
        .required()
        .label('Duration')
        .messages({
          'number.base': 'Duration must be a number',
          'number.integer': 'Duration must be an integer',
          'number.min': 'Duration must be at least 30 minutes',
          'number.max': 'Duration cannot exceed 480 minutes (8 hours)',
          'any.required': 'Duration is required',
        }),
    })
      .custom((value, helpers) => {
        const { reservationDateWithTime } = value;

        if (!reservationDateWithTime) {
          return helpers.error('custom.invalidDateTime');
        }

        const reservationDate = new Date(reservationDateWithTime);

        if (isNaN(reservationDate.getTime())) {
          return helpers.error('custom.invalidDateTime');
        }

        if (reservationDate < new Date()) {
          return helpers.error('custom.pastDateTime');
        }

        return value;
      }, 'Reservation DateTime validation')
      .messages({
        'custom.invalidDateTime':
          'Reservation date and time must be a valid date',
        'custom.pastDateTime':
          'Reservation date and time cannot be in the past',
      });

    return schema.validate(req.query, { abortEarly: false });
  };

  public getBestTable = (req: Request): ValidationResult => {
    const schema = Joi.object({
      partySize: Joi.string()
        .pattern(/^\d+$/)
        .required()
        .custom((value, helpers) => {
          const num = Number(value);
          if (num < 1) return helpers.error('any.min', { limit: 1 });
          if (num > 50) return helpers.error('any.max', { limit: 50 });
          return value;
        })
        .messages({
          'string.pattern.base': 'Party size must be a number',
          'any.required': 'Party size is required',
          'any.min': 'Party size must be at least 1',
          'any.max': 'Party size cannot exceed 50',
        }),
    });

    return schema.validate(req.query, { abortEarly: false });
  };
}

export default new TableValidatorUtil();
