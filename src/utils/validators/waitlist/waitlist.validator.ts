import Joi, { ValidationResult } from 'joi';
import { Request } from 'express';
import BaseValidatorUtil from '../base.validator';
import {
  CreateWaitlistDTO,
  UpdateWaitlistDTO,
  GetWaitlistsByRestaurantDTO,
  ConvertWaitlistToReservationDTO,
  GetWaitlistByCustomerDTO,
} from '../../../interfaces/dtos/waitlist';
import { WaitlistStatusEnum } from '../../../enums';

class WaitlistValidatorUtil extends BaseValidatorUtil {
  public create = (req: Request): ValidationResult => {
    const schema = Joi.object<CreateWaitlistDTO>({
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
      customerName: Joi.string()
        .trim()
        .min(2)
        .max(255)
        .required()
        .label('Customer Name')
        .messages({
          'string.base': 'Customer name must be a string',
          'string.empty': 'Customer name cannot be empty',
          'string.min': 'Customer name must be at least 2 characters',
          'string.max': 'Customer name cannot exceed 255 characters',
          'any.required': 'Customer name is required',
        }),
      customerEmail: Joi.string()
        .trim()
        .email()
        .required()
        .label('Customer Email')
        .messages({
          'string.base': 'Customer email must be a string',
          'string.empty': 'Customer email cannot be empty',
          'string.email': 'Customer email must be a valid email address',
          'any.required': 'Customer email is required',
        }),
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
      requestedDateWithTime: Joi.date()
        .required()
        .label('Requested Date and Time')
        .messages({
          'date.base': 'Requested date and time must be a valid date',
        }),
    })
      .custom((value, helpers) => {
        const { requestedDateWithTime } = value;

        if (requestedDateWithTime) {
          const resDateTime = new Date(requestedDateWithTime);

          if (isNaN(resDateTime.getTime())) {
            return helpers.error('custom.invalidDateTime');
          }

          if (resDateTime < new Date()) {
            return helpers.error('custom.pastDateTime');
          }
        }

        return value;
      }, 'DateTime validation')
      .messages({
        'custom.invalidDateTime':
          'Requested date and time must be a valid date',
        'custom.pastDateTime': 'Requested date and time cannot be in the past',
      });

    return schema.validate(req.body, { abortEarly: false });
  };

  public update = (req: Request): ValidationResult => {
    const schema = Joi.object<UpdateWaitlistDTO>({
      customerName: Joi.string()
        .trim()
        .min(2)
        .max(255)
        .optional()
        .label('Customer Name')
        .messages({
          'string.base': 'Customer name must be a string',
          'string.min': 'Customer name must be at least 2 characters',
          'string.max': 'Customer name cannot exceed 255 characters',
        }),
      customerEmail: Joi.string()
        .trim()
        .email()
        .optional()
        .label('Customer Email')
        .messages({
          'string.base': 'Customer email must be a string',
          'string.email': 'Customer email must be a valid email address',
        }),
      partySize: Joi.number()
        .integer()
        .min(1)
        .max(50)
        .optional()
        .label('Party Size')
        .messages({
          'number.base': 'Party size must be a number',
          'number.integer': 'Party size must be an integer',
          'number.min': 'Party size must be at least 1',
          'number.max': 'Party size cannot exceed 50',
        }),
      requestedDateWithTime: Joi.date()
        .optional()
        .label('Requested Date and Time')
        .messages({
          'date.base': 'Requested date and time must be a valid date',
        }),
      status: Joi.string()
        .valid(...Object.values(WaitlistStatusEnum))
        .optional()
        .label('Status')
        .messages({
          'string.base': 'Status must be a string',
          'any.only':
            'Status must be one of: waiting, notified, converted, expired',
        }),
    })
      .custom((value, helpers) => {
        const { requestedDateWithTime } = value;

        if (requestedDateWithTime) {
          const resDateTime = new Date(requestedDateWithTime);

          if (isNaN(resDateTime.getTime())) {
            return helpers.error('custom.invalidDateTime');
          }

          if (resDateTime < new Date()) {
            return helpers.error('custom.pastDateTime');
          }
        }

        return value;
      }, 'DateTime validation')
      .messages({
        'custom.invalidDateTime':
          'Requested date and time must be a valid date',
        'custom.pastDateTime': 'Requested date and time cannot be in the past',
      });

    return schema.validate(req.body, { abortEarly: false });
  };

  public getByRestaurant = (req: Request): ValidationResult => {
    const schema = Joi.object<GetWaitlistsByRestaurantDTO>({
      status: Joi.string()
        .valid('waiting', 'notified', 'converted', 'expired')
        .optional()
        .label('Status')
        .messages({
          'string.base': 'Status must be a string',
          'any.only':
            'Status must be one of: waiting, notified, converted, expired',
        }),
      date: Joi.date().optional().label('Date').messages({
        'date.base': 'Date must be a valid date',
      }),
    });

    return schema.validate(req.query, { abortEarly: false });
  };

  public convertToReservation = (req: Request): ValidationResult => {
    const schema = Joi.object<ConvertWaitlistToReservationDTO>({
      tableId: Joi.number()
        .integer()
        .positive()
        .required()
        .label('Table ID')
        .messages({
          'number.base': 'Table ID must be a number',
          'number.integer': 'Table ID must be an integer',
          'number.positive': 'Table ID must be positive',
          'any.required': 'Table ID is required',
        }),
      requestedDateWithTime: Joi.date()
        .required()
        .label('Requested Date and Time')
        .messages({
          'date.base': 'Requested date and time must be a valid date',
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
        const { requestedDateWithTime } = value;

        if (requestedDateWithTime) {
          const resDateTime = new Date(requestedDateWithTime);

          if (isNaN(resDateTime.getTime())) {
            return helpers.error('custom.invalidDateTime');
          }

          if (resDateTime < new Date()) {
            return helpers.error('custom.pastDateTime');
          }
        }

        return value;
      }, 'DateTime validation')
      .messages({
        'custom.invalidDateTime':
          'Requested date and time must be a valid date',
        'custom.pastDateTime': 'Requested date and time cannot be in the past',
      });

    return schema.validate(req.body, { abortEarly: false });
  };

  public getByCustomer = (req: Request): ValidationResult => {
    const schema = Joi.object<GetWaitlistByCustomerDTO>({
      customerEmail: Joi.string()
        .trim()
        .email()
        .required()
        .label('Customer Email')
        .messages({
          'string.base': 'Customer email must be a string',
          'string.empty': 'Customer email cannot be empty',
          'string.email': 'Customer email must be a valid email address',
          'any.required': 'Customer email is required',
        }),
      restaurantId: Joi.number()
        .integer()
        .positive()
        .optional()
        .label('Restaurant ID')
        .messages({
          'number.base': 'Restaurant ID must be a number',
          'number.integer': 'Restaurant ID must be an integer',
          'number.positive': 'Restaurant ID must be positive',
        }),
    });

    return schema.validate(req.query, { abortEarly: false });
  };
}

export default new WaitlistValidatorUtil();
