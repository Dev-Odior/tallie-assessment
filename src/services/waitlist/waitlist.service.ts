import BaseService from '../base.service';
import { Reservation, Restaurant, Waitlist } from '../../db/models';
import {
  CreateWaitlistDTO,
  UpdateWaitlistDTO,
} from '../../interfaces/dtos/waitlist';
import { restaurantService } from '../restaurnt';
import { WaitlistStatusEnum } from '../../enums';
import { BadRequestError, ConflictError } from '../../errors';
import { addMinutes } from 'date-fns';
import { Op, WhereOptions } from 'sequelize';

class WaitlistService extends BaseService<Waitlist> {
  constructor() {
    super(Waitlist, 'Waitlist');
  }

  public async createWaitlist(data: CreateWaitlistDTO): Promise<Waitlist> {
    const {
      restaurantId,
      requestedDateWithTime,
      customerEmail,
      customerName,
      partySize,
    } = data;

    await restaurantService.getOrError({
      id: restaurantId,
    });

    if (
      !(await restaurantService.isOperatingHours(
        restaurantId,
        requestedDateWithTime,
      ))
    ) {
      throw new BadRequestError('Restaurant is closed on this day');
    }

    const existingWaitlist = await this.get({
      restaurantId,
      requestedDateWithTime,
      status: WaitlistStatusEnum.WAITING,
    });

    if (existingWaitlist) {
      throw new ConflictError(
        'Customer already on waitlist for this date and time',
      );
    }

    const waitlist = await this.defaultModel.create({
      restaurantId,
      customerName,
      customerEmail,
      partySize,
      requestedDateWithTime,
      status: WaitlistStatusEnum.WAITING,
    });

    return waitlist;
  }

  public async updateWaitlist(
    id: number,
    data: UpdateWaitlistDTO,
  ): Promise<Waitlist> {
    const waitlist = await this.getOrError({ id });

    if (
      waitlist.status === WaitlistStatusEnum.CONVERTED ||
      waitlist.status === WaitlistStatusEnum.EXPIRED
    ) {
      throw new BadRequestError(
        `Cannot update ${waitlist.status} waitlist entry`,
      );
    }

    if (data.requestedDateWithTime) {
      const requestedDateWithTime = new Date(data.requestedDateWithTime);

      if (isNaN(requestedDateWithTime.getTime())) {
        throw new BadRequestError('Invalid requested date/time');
      }

      if (requestedDateWithTime.getTime() < Date.now()) {
        throw new BadRequestError('Cannot update to a time in the past');
      }
    }

    await waitlist.update(data);

    return waitlist;
  }

  public async waitingForSpot(reservation: Reservation): Promise<Waitlist[]> {
    const reservationStart = reservation.reservationDateWithTime;
    const reservationEnd = addMinutes(
      reservationStart,
      reservation.durationMinutes,
    );

    const where: WhereOptions<Waitlist> = {
      restaurantId: reservation.restaurantId,
      status: WaitlistStatusEnum.WAITING,
      requestedDateWithTime: {
        [Op.between]: [reservationStart, reservationEnd],
      },
    };

    const waitlists = await Waitlist.findAll({
      where,
      order: [['requestedDateWithTime', 'ASC']],
    });

    return waitlists;
  }
}

export default new WaitlistService();
