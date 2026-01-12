import { Router, Request, Response } from 'express';
import serverConfig from '../../config/server.config';
import systemMiddleware from '../../middlewares/system.middleware';
import reservationRoutes from './reservation';
import tableRoutes from './table';
import waitlistRoutes from './waitlist';
import restaurantRoutes from './restaurant';

class V1Routes {
  public router: Router;

  constructor() {
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.get('/', (req: Request, res: Response) => {
      res.status(200).json({
        message:
          'Welcome to Tallie Assessment Table Reservation Booking API (V1).',
        data: {
          service: serverConfig.node.service,
          environment: serverConfig.node.env,
          version: serverConfig.node.version,
        },
      });
    });

    this.router.use(systemMiddleware.formatRequestQuery);

    this.router.use('/reservation', reservationRoutes);
    this.router.use('/table', tableRoutes);
    this.router.use('/waitlist', waitlistRoutes);
    this.router.use('/restaurant', restaurantRoutes);
  }
}

export default new V1Routes().router;
