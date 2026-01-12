import Joi, { ValidationResult } from 'joi';
import { Request } from 'express';
import BaseValidatorUtil from '../base.validator';
import {
  CreateReservationDTO,
  UpdateReservationDTO,
  GetReservationsByRestaurantDTO,
  GetReservationsByDateDTO,
  GetReservationsByCustomerDTO,
  GetAvailableTimeSlotsDTO,
  CheckReservationConflictDTO,
} from '../../../interfaces/dtos/reservation';

class ReservationValidatorUtil extends BaseValidatorUtil {
  public create = (req: Request): ValidationResult => {
    const schema = Joi.object<CreateReservationDTO>({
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
      reservationDateWithTime: Joi.date()
        .required()
        .label('Reservation Date and Time')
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
        const resDateTime = new Date(reservationDateWithTime);

        if (isNaN(resDateTime.getTime())) {
          return helpers.error('custom.invalidDateTime');
        }

        if (resDateTime < new Date()) {
          return helpers.error('custom.pastDateTime');
        }

        return value;
      }, 'DateTime validation')
      .messages({
        'custom.invalidDateTime':
          'Reservation date and time must be a valid date',
        'custom.pastDateTime':
          'Reservation date and time cannot be in the past',
      });

    return schema.validate(req.body, { abortEarly: false });
  };

  public update = (req: Request): ValidationResult => {
    const schema = Joi.object<UpdateReservationDTO>({
      tableId: Joi.number()
        .integer()
        .positive()
        .optional()
        .label('Table ID')
        .messages({
          'number.base': 'Table ID must be a number',
          'number.integer': 'Table ID must be an integer',
          'number.positive': 'Table ID must be positive',
        }),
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
      reservationDateWithTime: Joi.date()
        .optional()
        .label('Reservation Date and Time')
        .messages({
          'date.base': 'Reservation date and time must be a valid date',
        }),
      durationMinutes: Joi.number()
        .integer()
        .min(30)
        .max(480)
        .optional()
        .label('Duration')
        .messages({
          'number.base': 'Duration must be a number',
          'number.integer': 'Duration must be an integer',
          'number.min': 'Duration must be at least 30 minutes',
          'number.max': 'Duration cannot exceed 480 minutes (8 hours)',
        }),
      status: Joi.string()
        .valid('pending', 'confirmed', 'completed', 'cancelled')
        .optional()
        .label('Status')
        .messages({
          'string.base': 'Status must be a string',
          'any.only':
            'Status must be one of: pending, confirmed, completed, cancelled',
        }),
    })
      .custom((value, helpers) => {
        const { reservationDateWithTime } = value;

        if (reservationDateWithTime) {
          const resDateTime = new Date(reservationDateWithTime);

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
          'Reservation date and time must be a valid date',
        'custom.pastDateTime':
          'Reservation date and time cannot be in the past',
      });

    return schema.validate(req.body, { abortEarly: false });
  };

  public getByRestaurant = (req: Request): ValidationResult => {
    const schema = Joi.object<GetReservationsByRestaurantDTO>({
      date: Joi.date().optional().label('Date').messages({
        'date.base': 'Date must be a valid date',
      }),
      status: Joi.string()
        .valid('pending', 'confirmed', 'completed', 'cancelled')
        .optional()
        .label('Status')
        .messages({
          'string.base': 'Status must be a string',
          'any.only':
            'Status must be one of: pending, confirmed, completed, cancelled',
        }),
    });

    return schema.validate(req.query, { abortEarly: false });
  };

  public getByDateRange = (req: Request): ValidationResult => {
    const schema = Joi.object<GetReservationsByDateDTO>({
      startDate: Joi.date().required().label('Start Date').messages({
        'date.base': 'Start date must be a valid date',
        'any.required': 'Start date is required',
      }),
      endDate: Joi.date().required().label('End Date').messages({
        'date.base': 'End date must be a valid date',
        'any.required': 'End date is required',
      }),
    })
      .custom((value, helpers) => {
        const { startDate, endDate } = value;

        if (startDate && endDate) {
          const start = new Date(startDate);
          const end = new Date(endDate);

          if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return helpers.error('custom.invalidDateTime');
          }

          if (end < start) {
            return helpers.error('custom.endAfterStart');
          }
        }

        return value;
      }, 'Date range validation')
      .messages({
        'custom.invalidDateTime': 'Start and end dates must be valid dates',
        'custom.endAfterStart': 'End date must be after start date',
      });

    return schema.validate(req.query, { abortEarly: false });
  };

  public getAvailableTimeSlots = (req: Request): ValidationResult => {
    const schema = Joi.object<GetAvailableTimeSlotsDTO>({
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
      date: Joi.date().required().label('Date').messages({
        'date.base': 'Date must be a valid date',
        'any.required': 'Date is required',
      }),
      durationMinutes: Joi.number()
        .integer()
        .min(30)
        .max(480)
        .optional()
        .default(120)
        .label('Duration')
        .messages({
          'number.base': 'Duration must be a number',
          'number.integer': 'Duration must be an integer',
          'number.min': 'Duration must be at least 30 minutes',
          'number.max': 'Duration cannot exceed 480 minutes (8 hours)',
        }),
    });

    return schema.validate(req.query, { abortEarly: false });
  };

  public checkConflict = (req: Request): ValidationResult => {
    const schema = Joi.object<CheckReservationConflictDTO>({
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
      reservationDateWithTime: Joi.date()
        .required()
        .label('Reservation Date and Time')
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
      excludeReservationId: Joi.number()
        .integer()
        .positive()
        .optional()
        .label('Exclude Reservation ID')
        .messages({
          'number.base': 'Exclude reservation ID must be a number',
          'number.integer': 'Exclude reservation ID must be an integer',
          'number.positive': 'Exclude reservation ID must be positive',
        }),
    })
      .custom((value, helpers) => {
        const { reservationDateWithTime } = value;
        const resDateTime = new Date(reservationDateWithTime);

        if (isNaN(resDateTime.getTime())) {
          return helpers.error('custom.invalidDateTime');
        }

        if (resDateTime < new Date()) {
          return helpers.error('custom.pastDateTime');
        }

        return value;
      }, 'DateTime validation')
      .messages({
        'custom.invalidDateTime':
          'Reservation date and time must be a valid date',
        'custom.pastDateTime':
          'Reservation date and time cannot be in the past',
      });

    return schema.validate(req.body, { abortEarly: false });
  };

  public getByCustomer = (req: Request): ValidationResult => {
    const schema = Joi.object<GetReservationsByCustomerDTO>({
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

export default new ReservationValidatorUtil();
