import { Request, Response, NextFunction } from 'express';
import { tableService } from '../../../services';
import { Op } from 'sequelize';
import { GetAvailableTablesDTO } from '../../../interfaces/dtos';

export default class TableController {
  protected async createTable(req: Request, res: Response, next: NextFunction) {
    try {
      const { body } = req;

      const data = await tableService.createTable(body);

      res.status(201).json({ message: 'Table created successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async updateTable(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        body,
        paramIds: { id },
      } = req;

      const data = await tableService.updateTable(id, body);

      res.status(200).json({ message: 'Table updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async getTablesByRestaurant(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { restaurantId },
        queryOpts,
      } = req;

      const data = await tableService.getAllPaginated(
        { restaurantId },
        queryOpts,
      );

      res.status(200).json({ message: 'Tables retrieved successfully', data });
    } catch (err) {
      next(err);
    }
  }

  protected async deleteTable(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        paramIds: { id },
      } = req;

      await tableService.deleteTable(id);

      res.status(200).json({ message: 'Table deleted successfully' });
    } catch (err) {
      next(err);
    }
  }

  protected async getAvailableTables(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { restaurantId },
        query,
      } = req;

      const data = await tableService.getAvailableTables(
        restaurantId,
        query as unknown as GetAvailableTablesDTO,
      );

      res.status(200).json({
        message: 'Available tables retrieved successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async getBestTables(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { restaurantId },
        query: { partySize },
        queryOpts,
      } = req;

      const data = await tableService.getAllPaginated(
        {
          restaurantId,
          capacity: {
            [Op.gte]: Number(partySize),
          },
        },
        queryOpts,
      );

      res.status(200).json({
        message: 'Available tables retrieved successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
