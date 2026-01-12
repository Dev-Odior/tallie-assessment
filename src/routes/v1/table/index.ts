import { Router } from 'express';
import { TableController } from '../../../controllers/v1';
import systemMiddleware from '../../../middlewares/system.middleware';
import { tableValidatorUtil } from '../../../utils/validators';

class TableRoutes extends TableController {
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
      systemMiddleware.validateRequestBody(tableValidatorUtil.create),
      this.createTable,
    );

    this.router.get(
      '/restaurant/:restaurantId',
      systemMiddleware.formatRequestParamId('restaurantId'),
      this.getTablesByRestaurant,
    );

    this.router.get(
      '/restaurant/:restaurantId/best-table',
      systemMiddleware.formatRequestParamId('restaurantId'),
      systemMiddleware.validateRequestBody(tableValidatorUtil.getBestTable),
      this.getBestTables,
    );

    this.router.get(
      '/restaurant/:restaurantId/available',
      systemMiddleware.formatRequestParamId('restaurantId'),
      systemMiddleware.validateRequestBody(
        tableValidatorUtil.getAvailableTables,
      ),
      this.getAvailableTables,
    );

    this.router.patch(
      '/:id',
      systemMiddleware.formatRequestParamId('id'),
      systemMiddleware.validateRequestBody(tableValidatorUtil.update),
      this.updateTable,
    );

    this.router.delete(
      '/:id',
      systemMiddleware.formatRequestParamId('id'),
      this.deleteTable,
    );
  }
}

export default new TableRoutes().router;
