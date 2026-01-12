import { Request, Response, NextFunction } from 'express';
import { restaurantService } from '../../../services';

export default class RestaurantController {
  protected async createRestaurant(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { body } = req;

      const data = await restaurantService.createRestaurant(body);

      res
        .status(201)
        .json({ message: 'Restaurant created successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async updateRestaurant(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
        body,
      } = req;

      const data = await restaurantService.updateRestaurant(id, body);
      res
        .status(200)
        .json({ message: 'Restaurant updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async getRestaurantWithTables(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        queryOpts,
        paramIds: { id },
      } = req;

      const data = await restaurantService.getRestaurantWithTables(id);
      res
        .status(200)
        .json({ message: 'Restaurant retrieved successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async listRestaurants(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { queryOpts } = req;

      const data = await restaurantService.getAllPaginated({}, queryOpts);

      res.status(200).json({
        message: 'Restaurants retrieved successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async getRestaurantById(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
      } = req;

      const data = await restaurantService.getOrError({ id });

      res
        .status(200)
        .json({ message: 'Restaurant retrieved successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async deleteRestaurant(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
      } = req;

      await restaurantService.deleteRestaurant(id);

      res.status(200).json({ message: 'Restaurant deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
}
