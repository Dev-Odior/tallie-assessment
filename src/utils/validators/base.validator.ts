import Joi, { ValidationOptions } from 'joi';

class BaseValidatorUtil {
  protected validate = (schema: Joi.AnySchema, payload: unknown) => {
    return schema.validate(payload, this.validationOption);
  };

  protected nullableStringFields = ['', null];

  private validationOption: ValidationOptions = {
    errors: { wrap: { label: '' } },
    abortEarly: false,
  };
}

export default BaseValidatorUtil;
