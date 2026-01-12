import { Request, Response, NextFunction } from 'express';
import { waitlistService } from '../../../services';

export default class WaitlistController {
  protected async createWaitlist(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { body } = req;

      const data = await waitlistService.createWaitlist(body);

      res
        .status(201)
        .json({ message: 'Waitlist entry created successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async updateWaitlist(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
        body,
      } = req;

      const data = await waitlistService.updateWaitlist(id, body);

      res
        .status(200)
        .json({ message: 'Waitlist entry updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async waitListByRestaurant(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
        queryOpts,
      } = req;

      const data = await waitlistService.getAllPaginated(
        { restaurantId: id },
        queryOpts,
      );

      res.status(200).json({
        message: 'Waitlist by restaurant retrieved successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async getWaitlistById(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
      } = req;

      const data = await waitlistService.getOrError({ id });

      res
        .status(200)
        .json({ message: 'Waitlist entry retrieved successfully', data });
    } catch (err) {
      next(err);
    }
  }
}
