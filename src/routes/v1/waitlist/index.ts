import { Router } from 'express';
import { WaitlistController } from '../../../controllers/v1';
import systemMiddleware from '../../../middlewares/system.middleware';
import { waitlistValidatorUtil } from '../../../utils/validators';

class WaitlistRoutes extends WaitlistController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    this.router.post(
      '/',
      systemMiddleware.validateRequestBody(waitlistValidatorUtil.create),
      this.createWaitlist,
    );

    this.router.get(
      '/:id',
      systemMiddleware.formatRequestParamId('id'),
      this.getWaitlistById,
    );

    this.router.patch(
      '/:id',
      systemMiddleware.formatRequestParamId('id'),
      systemMiddleware.validateRequestBody(waitlistValidatorUtil.update),
      this.updateWaitlist,
    );

    this.router.get(
      '/:id/restaurant',
      systemMiddleware.formatRequestParamId('id'),
      this.waitListByRestaurant,
    );
  }
}

export default new WaitlistRoutes().router;
