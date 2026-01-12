import { Router } from 'express';
import { RestaurantController } from '../../../controllers/v1';
import systemMiddleware from '../../../middlewares/system.middleware';
import { restaurantValidatorUtil } from '../../../utils/validators';

class RestaurantRoutes extends RestaurantController {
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
      systemMiddleware.validateRequestBody(restaurantValidatorUtil.create),
      this.createRestaurant,
    );

    this.router.patch(
      '/:id',
      systemMiddleware.formatRequestParamId('id'),
      systemMiddleware.validateRequestBody(restaurantValidatorUtil.update),
      this.updateRestaurant,
    );

    this.router.get(
      '/:id/tables',
      systemMiddleware.formatRequestParamId('id'),
      this.getRestaurantWithTables,
    );

    this.router.get('/', this.listRestaurants);

    this.router.get(
      '/:id',
      systemMiddleware.formatRequestParamId('id'),
      this.getRestaurantById,
    );

    this.router.delete(
      '/:id',
      systemMiddleware.formatRequestParamId('id'),
      this.deleteRestaurant,
    );
  }
}

export default new RestaurantRoutes().router;
