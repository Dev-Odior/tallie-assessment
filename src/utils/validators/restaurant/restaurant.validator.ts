import Joi, { ValidationResult } from 'joi';
import { Request } from 'express';
import BaseValidatorUtil from '../base.validator';
import {
  CreateRestaurantDTO,
  UpdateRestaurantDTO,
} from '../../../interfaces/dtos/restaurant';

class RestaurantValidatorUtil extends BaseValidatorUtil {
  public create = (req: Request): ValidationResult => {
    const schema = Joi.object<CreateRestaurantDTO>({
      name: Joi.string()
        .trim()
        .min(2)
        .max(255)
        .required()
        .label('Restaurant Name')
        .messages({
          'string.base': 'Restaurant name must be a string',
          'string.empty': 'Restaurant name cannot be empty',
          'string.min': 'Restaurant name must be at least 2 characters',
          'string.max': 'Restaurant name cannot exceed 255 characters',
          'any.required': 'Restaurant name is required',
        }),

      openingTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .required()
        .label('Opening Time')
        .messages({
          'string.pattern.base':
            'Opening time must be in HH:mm or HH:mm:ss format',
          'any.required': 'Opening time is required',
        }),

      closingTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .required()
        .label('Closing Time')
        .messages({
          'string.pattern.base':
            'Closing time must be in HH:mm or HH:mm:ss format',
          'any.required': 'Closing time is required',
        }),

      totalTables: Joi.number()
        .integer()
        .min(0)
        .required()
        .label('Total Tables')
        .messages({
          'number.base': 'Total tables must be a number',
          'number.integer': 'Total tables must be an integer',
          'number.min': 'Total tables cannot be negative',
          'any.required': 'Total tables is required',
        }),

      daysOpen: Joi.array()
        .items(Joi.number().integer().min(0).max(6))
        .min(1)
        .required()
        .label('Days Open')
        .messages({
          'array.base': 'Days open must be an array of integers',
          'array.min': 'At least one day must be selected',
          'number.base': 'Each day must be a number from 0 to 6',
          'number.min': 'Day cannot be less than 0',
          'number.max': 'Day cannot be greater than 6',
          'any.required': 'Days open is required',
        }),
    })
      .custom((value, helpers) => {
        const { openingTime, closingTime } = value;

        if (openingTime && closingTime) {
          const [openH, openM, openS = '0'] = openingTime
            .split(':')
            .map(Number);
          const [closeH, closeM, closeS = '0'] = closingTime
            .split(':')
            .map(Number);

          const opening = openH * 3600 + openM * 60 + openS;
          const closing = closeH * 3600 + closeM * 60 + closeS;

          if (closing <= opening) {
            return helpers.error('custom.closingAfterOpening');
          }
        }

        return value;
      }, 'Time validation')
      .messages({
        'custom.closingAfterOpening': 'Closing time must be after opening time',
      });

    return schema.validate(req.body, { abortEarly: false });
  };

  public update = (req: Request): ValidationResult => {
    const schema = Joi.object<UpdateRestaurantDTO>({
      name: Joi.string()
        .trim()
        .min(2)
        .max(255)
        .optional()
        .label('Restaurant Name')
        .messages({
          'string.base': 'Restaurant name must be a string',
          'string.min': 'Restaurant name must be at least 2 characters',
          'string.max': 'Restaurant name cannot exceed 255 characters',
        }),

      openingTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .optional()
        .label('Opening Time')
        .messages({
          'string.pattern.base':
            'Opening time must be in HH:mm or HH:mm:ss format',
        }),

      closingTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .optional()
        .label('Closing Time')
        .messages({
          'string.pattern.base':
            'Closing time must be in HH:mm or HH:mm:ss format',
        }),

      totalTables: Joi.number()
        .integer()
        .min(0)
        .optional()
        .label('Total Tables')
        .messages({
          'number.base': 'Total tables must be a number',
          'number.integer': 'Total tables must be an integer',
          'number.min': 'Total tables cannot be negative',
        }),

      daysOpen: Joi.array()
        .items(Joi.number().integer().min(0).max(6))
        .optional()
        .label('Days Open')
        .messages({
          'array.base': 'Days open must be an array of integers',
          'number.base': 'Each day must be a number from 0 to 6',
          'number.min': 'Day cannot be less than 0',
          'number.max': 'Day cannot be greater than 6',
        }),
    })
      .custom((value, helpers) => {
        const { openingTime, closingTime } = value;

        if (openingTime && closingTime) {
          const [openH, openM, openS = '0'] = openingTime
            .split(':')
            .map(Number);
          const [closeH, closeM, closeS = '0'] = closingTime
            .split(':')
            .map(Number);

          const opening = openH * 3600 + openM * 60 + openS;
          const closing = closeH * 3600 + closeM * 60 + closeS;

          if (closing <= opening) {
            return helpers.error('custom.closingAfterOpening');
          }
        }

        return value;
      }, 'Time validation')
      .messages({
        'custom.closingAfterOpening': 'Closing time must be after opening time',
      });

    return schema.validate(req.body, { abortEarly: false });
  };
}

export default new RestaurantValidatorUtil();
