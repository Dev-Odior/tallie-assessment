import { Request, Response, NextFunction } from 'express';
import { reservationService, restaurantService } from '../../../services';
import { WhereOptions } from 'sequelize';
import { Reservation } from '../../../db/models';

export default class ReservationController {
  protected async createReservation(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { body } = req;

      const data = await reservationService.createReservation(body);

      res
        .status(201)
        .json({ message: 'Reservation created successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async updateReservation(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        body,
        paramIds: { id },
      } = req;

      const data = await reservationService.updateReservation(id, body);

      res
        .status(200)
        .json({ message: 'Reservation updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async cancelReservation(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
      } = req;

      const data = await reservationService.cancelReservation(id);
      res
        .status(200)
        .json({ message: 'Reservation cancelled successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async confirmReservation(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
      } = req;

      const data = await reservationService.confirmReservation(id);

      res
        .status(200)
        .json({ message: 'Reservation confirmed successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async completeReservation(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
      } = req;

      const data = await reservationService.completeReservation(id);

      res
        .status(200)
        .json({ message: 'Reservation completed successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async getReservationById(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
      } = req;

      const data = await reservationService.get(
        { id },
        reservationService.includables,
      );

      res
        .status(200)
        .json({ message: 'Reservation retrieved successfully', data });
    } catch (err) {
      next(err);
    }
  }

  // TODO: MORE FILTERS HERE.
  protected async getReservationsByCustomer(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { body } = req;

      const data = await reservationService.getReservationsByCustomer(body);

      res.status(200).json({
        message: 'Customer Reservations retrieved successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async getReservationsByRestaurant(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { restaurantId },
        queryOpts,
      } = req;

      await restaurantService.getOrError({ id: restaurantId });

      // add where clauses
      const where: WhereOptions<Reservation> = {
        restaurantId,
      };

      const data = await reservationService.getAllPaginated(
        { restaurantId },
        queryOpts,
      );

      res.status(200).json({
        message: 'Customer Reservations retrieved successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async checkReservationConflict(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { body } = req;

      const hasConflict =
        await reservationService.checkReservationConflict(body);

      res.status(200).json({
        message: 'Reservation conflict checked successfully',
        data: { hasConflict },
      });
    } catch (err) {
      next(err);
    }
  }

  protected async deleteReservation(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
      } = req;
      await reservationService.deleteReservation(id);

      res.status(200).json({ message: 'Reservation deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
}
