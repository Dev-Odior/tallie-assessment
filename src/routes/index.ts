import { Router, Request, Response } from 'express';
import serverConfig from '../config/server.config';

import v1Routes from './v1';

class Routes {
  public router: Router;

  constructor() {
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.get('/', (req: Request, res: Response) => {
      res.status(200).json({
        message: 'Welcome to Tallie Assessment Table Reservation Booking API.',
        data: {
          service: serverConfig.node.service,
          environment: serverConfig.node.env,
        },
      });
    });

    this.router.use('/v1', v1Routes);
  }
}

export default new Routes().router;
