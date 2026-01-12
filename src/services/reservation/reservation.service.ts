import BaseService from '../base.service';
import { Reservation, Restaurant, Table } from '../../db/models';
import {
  CreateReservationDTO,
  UpdateReservationDTO,
  GetReservationsByCustomerDTO,
  GetAvailableTimeSlotsDTO,
  CheckReservationConflictDTO,
} from '../../interfaces/dtos/reservation';
import { Op, WhereOptions } from 'sequelize';
import { tableService } from '../table';
import { ReservationStatusEnum } from '../../enums';
import { restaurantService } from '../restaurnt';
import { BadRequestError } from '../../errors';
import { isBefore } from 'date-fns';
import { pubsub } from '../../utils/pubsub.util';
import { mockNotificationService } from '../notification';
import { RedisOption } from '../../interfaces';
import redisClient from '../../client/redis.client';
import helperUtil from '../../utils/helper.util';

class ReservationService extends BaseService<Reservation> {
  constructor() {
    super(Reservation, 'Reservation');
  }

  public includables = [
    this.generateIncludeable(Restaurant, 'restaurant', ['id', 'name']),
    this.generateIncludeable(Table, 'table', ['id', 'tableNumber', 'capacity']),
  ];

  public async createReservation(
    data: CreateReservationDTO,
  ): Promise<Reservation> {
    const {
      restaurantId,
      tableId,
      reservationDateWithTime,
      customerEmail,
      customerName,
      partySize,
      durationMinutes,
    } = data;

    const [restaurant, table] = await Promise.all([
      await restaurantService.getOrError({ id: restaurantId }),
      tableService.getOrError({ id: tableId }),
    ]);

    if (table.restaurantId !== restaurantId) {
      throw new BadRequestError('Table does not belong to this restaurant');
    }

    if (partySize > table.capacity) {
      throw new BadRequestError(
        `Party size (${partySize}) exceeds table capacity (${table.capacity})`,
      );
    }

    const reservationDateTime = new Date(reservationDateWithTime);
    const today = new Date();

    if (isBefore(reservationDateTime, today)) {
      throw new BadRequestError('Cannot create reservation in the past');
    }

    await this.restaurantOpenedHelper(restaurantId, reservationDateTime);

    const hasConflict = await this.checkReservationConflict({
      tableId,
      reservationDateWithTime,
      durationMinutes,
    });

    if (hasConflict) {
      throw new BadRequestError('Table is already reserved for this time slot');
    }

    const reservation = await this.defaultModel.create({
      restaurantId,
      tableId,
      customerName,
      customerEmail,
      partySize,
      reservationDateWithTime,
      durationMinutes,
      status: ReservationStatusEnum.PENDING,
    });

    await this.redisHelper(reservation);
    return reservation;
  }

  public async updateReservation(
    id: number,
    data: UpdateReservationDTO,
  ): Promise<Reservation> {
    const { tableId, partySize, reservationDateWithTime, durationMinutes } =
      data;
    const reservation = await this.getOrError({ id });

    if (
      reservation.status === ReservationStatusEnum.CANCELLED ||
      reservation.status === ReservationStatusEnum.COMPLETED
    ) {
      throw new BadRequestError(
        `Cannot update ${reservation.status} reservation`,
      );
    }

    if (tableId && tableId !== reservation.tableId) {
      const table = await tableService.getOrError({ id: tableId });

      if (table.restaurantId !== reservation.restaurantId) {
        throw new BadRequestError('Table does not belong to this restaurant');
      }

      const effectivePartySize = data.partySize || reservation.partySize;

      if (effectivePartySize > table.capacity) {
        throw new BadRequestError(
          `Party size (${effectivePartySize}) exceeds table capacity (${table.capacity})`,
        );
      }
    }

    if (partySize) {
      const effectiveTableId = data.tableId || reservation.tableId;
      const table = await tableService.getOrError({ id: effectiveTableId });

      if (data.partySize > table.capacity) {
        throw new BadRequestError(
          `Party size (${data.partySize}) exceeds table capacity (${table.capacity})`,
        );
      }
    }

    //Note: If updating date/time, table, or duration, check for conflicts, a
    if (reservationDateWithTime || tableId || durationMinutes) {
      if (reservationDateWithTime) {
        const reservationDateTime = new Date(reservationDateWithTime);

        await this.restaurantOpenedHelper(
          reservation.restaurantId,
          reservationDateTime,
        );
      }

      const effectiveReservationDateWithTime =
        data.reservationDateWithTime || reservation.reservationDateWithTime;

      const effectiveTableId = data.tableId || reservation.tableId;

      const effectiveDurationMinutes =
        data.durationMinutes || reservation.durationMinutes;

      const dateTime = new Date(effectiveReservationDateWithTime);

      if (dateTime < new Date()) {
        throw new BadRequestError('Cannot update to a time in the past');
      }

      const hasConflict = await this.checkReservationConflict({
        tableId: effectiveTableId,
        reservationDateWithTime: effectiveReservationDateWithTime,
        durationMinutes: effectiveDurationMinutes,
        excludeReservationId: id,
      });

      if (hasConflict) {
        throw new BadRequestError(
          'Table is already reserved for this time slot',
        );
      }
    }

    await reservation.update(data);

    await this.redisHelper(reservation);
    return reservation;
  }

  public async cancelReservation(id: number): Promise<Reservation> {
    console.log('This got hit x1');
    const reservation = await this.getOrError({ id });

    if (reservation.status === ReservationStatusEnum.CANCELLED) {
      throw new BadRequestError('Reservation is already cancelled');
    }

    if (reservation.status === ReservationStatusEnum.COMPLETED) {
      throw new BadRequestError('Cannot cancel completed reservation');
    }

    await reservation.update({ status: ReservationStatusEnum.CANCELLED });

    await redisClient.delete(RedisOption.TABLES, reservation.restaurantId);
    await redisClient.delete(RedisOption.RESTAURANT, reservation.restaurantId);

    await this.redisHelper(reservation);
    pubsub.emit('reservation.cancel', reservation);

    return reservation;
  }

  public async confirmReservation(id: number): Promise<Reservation> {
    const reservation = await this.getOrError({ id });

    if (reservation.status === ReservationStatusEnum.CANCELLED) {
      throw new BadRequestError('Cannot confirm cancelled reservation');
    }

    if (reservation.status === ReservationStatusEnum.COMPLETED) {
      throw new BadRequestError('Cannot confirm completed reservation');
    }

    await reservation.update({ status: ReservationStatusEnum.CONFIRMED });

    await mockNotificationService.handleReservation(
      ReservationStatusEnum.CONFIRMED,
      reservation,
    );

    return reservation;
  }

  public async completeReservation(id: number): Promise<Reservation> {
    const reservation = await this.getOrError({ id });

    if (reservation.status === 'cancelled') {
      throw new BadRequestError('Cannot complete cancelled reservation');
    }

    await reservation.update({ status: ReservationStatusEnum.COMPLETED });

    await mockNotificationService.handleReservation(
      ReservationStatusEnum.COMPLETED,
      reservation,
    );

    await this.redisHelper(reservation);

    return reservation;
  }

  public async getReservationsByCustomer(
    data: GetReservationsByCustomerDTO,
  ): Promise<Reservation[]> {
    const where: WhereOptions<Reservation> = {
      ...data,
    };

    const reservations = await this.getAll(where, this.includables, undefined, [
      ['reservationDateWithTime', 'DESC'],
    ]);

    return reservations;
  }

  public async checkReservationConflict(
    data: CheckReservationConflictDTO,
  ): Promise<boolean> {
    const { restaurantId, reservationDateWithTime, durationMinutes, tableId } =
      data;

    const reservationStart = new Date(reservationDateWithTime).getTime();
    const reservationEnd = reservationStart + durationMinutes * 60_000;

    const where: WhereOptions<Reservation> = {
      ...(restaurantId && { restaurantId }),
      tableId,
      status: {
        [Op.in]: [
          ReservationStatusEnum.PENDING,
          ReservationStatusEnum.CONFIRMED,
        ],
      },
    };

    if (data?.excludeReservationId) {
      where.id = { [Op.ne]: data?.excludeReservationId };
    }

    const existingReservations = await this.getAll(where);

    for (const reservation of existingReservations) {
      const existingStart = new Date(
        reservation.reservationDateWithTime,
      ).getTime();

      const existingEnd = existingStart + reservation.durationMinutes * 60_000;

      if (reservationStart < existingEnd && reservationEnd > existingStart) {
        return true;
      }
    }

    return false;
  }

  public async deleteReservation(id: number): Promise<boolean> {
    const reservation = await this.getOrError({ id });

    if (
      reservation.status === ReservationStatusEnum.PENDING ||
      reservation.status === ReservationStatusEnum.CONFIRMED
    ) {
      throw new BadRequestError(
        'Cannot delete active reservation. Please cancel it first.',
      );
    }

    await reservation.destroy();
    return true;
  }

  private async redisHelper(reservation: Reservation) {
    const { id } = reservation;

    await redisClient.delete(RedisOption.TABLES, id);
    await redisClient.delete(RedisOption.RESTAURANT, id);
  }

  private async restaurantOpenedHelper(restaurantId: number, date: Date) {
    // Note: checking if the restaurant is open
    const isOpen = await restaurantService.isOperatingHours(restaurantId, date);

    if (!isOpen) {
      throw new BadRequestError('Restaurant is not available at this time');
    }
  }
}

export default new ReservationService();
