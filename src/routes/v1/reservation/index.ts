import { Router } from 'express';
import { ReservationController } from '../../../controllers/v1';
import systemMiddleware from '../../../middlewares/system.middleware';
import reservationValidator from '../../../utils/validators/reservation/reservation.validator';

class ReservationRoutes extends ReservationController {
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
      systemMiddleware.validateRequestBody(reservationValidator.create),
      this.createReservation,
    );

    this.router.get(
      '/customer/mine',
      systemMiddleware.validateRequestBody(reservationValidator.getByCustomer),
      this.getReservationsByCustomer,
    );

    this.router
      .route('/:id')
      .patch(
        systemMiddleware.formatRequestParamId('id'),
        systemMiddleware.validateRequestBody(reservationValidator.update),
        this.updateReservation,
      )
      .delete(
        systemMiddleware.formatRequestParamId('id'),
        this.deleteReservation,
      )
      .get(
        systemMiddleware.formatRequestParamId('id'),
        this.getReservationById,
      );

    this.router.get(
      '/:restaurantId/restaurant',
      systemMiddleware.formatRequestParamId('restaurantId'),
      this.getReservationsByRestaurant,
    );

    this.router.post(
      '/check-conflict',
      systemMiddleware.validateRequestBody(reservationValidator.checkConflict),
      this.checkReservationConflict,
    );

    this.router.patch(
      '/:id/confirm',
      systemMiddleware.formatRequestParamId('id'),
      this.confirmReservation,
    );

    this.router.patch(
      '/:id/cancel',
      systemMiddleware.formatRequestParamId('id'),
      this.cancelReservation,
    );

    this.router.patch(
      '/:id/complete',
      systemMiddleware.formatRequestParamId('id'),
      this.completeReservation,
    );
  }
}

export default new ReservationRoutes().router;
