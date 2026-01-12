import BaseService from '../base.service';
import { Table, Reservation } from '../../db/models';
import {
  CreateTableDTO,
  UpdateTableDTO,
  CheckTableAvailabilityDTO,
  GetAvailableTablesDTO,
} from '../../interfaces/dtos/table';
import { Op, WhereOptions } from 'sequelize';
import { restaurantService } from '../restaurnt';
import { BadRequestError } from '../../errors';
import { reservationService } from '../reservation';
import { ReservationStatusEnum } from '../../enums';
import { addMinutes, isBefore, isAfter, getDay, format } from 'date-fns';
import redisClient from '../../client/redis.client';
import { RedisOption } from '../../interfaces';

class TableService extends BaseService<Table> {
  constructor() {
    super(Table, 'Table');
  }

  public async createTable(data: CreateTableDTO): Promise<Table> {
    const { restaurantId, capacity } = data;

    const restaurant = await restaurantService.getOrError({ id: restaurantId });

    const lastTable = await this.defaultModel.findOne({
      where: { restaurantId },
      order: [['tableNumber', 'DESC']],
    });

    const nextTableNumber =
      lastTable && lastTable.tableNumber ? lastTable.tableNumber + 1 : 1;

    const currentTableCount = await this.count({ restaurantId });

    if (currentTableCount >= restaurant.totalTables) {
      throw new BadRequestError(
        `Cannot add more tables. Restaurant limit is ${restaurant.totalTables} tables`,
      );
    }

    const table = await this.defaultModel.create({
      restaurantId,
      tableNumber: nextTableNumber,
      capacity,
    });

    await redisClient.delete(RedisOption.RESTAURANT, restaurantId);

    return table;
  }

  public async updateTable(id: number, data: UpdateTableDTO): Promise<Table> {
    const { capacity, restaurantId } = data;

    const restaurant = await restaurantService.getOrError({ id: restaurantId });

    const table = await this.getOrError({ id, restaurantId: restaurant.id });

    if (capacity !== undefined && capacity < table.capacity) {
      const futureReservations = await reservationService.getAll(
        this.reservationWhereBuilder(id),
      );

      const invalidReservations = futureReservations.filter(
        (reservation) => reservation.partySize > capacity,
      );

      if (invalidReservations.length > 0) {
        throw new BadRequestError(
          `Cannot reduce capacity. ${invalidReservations.length} future reservation(s) require more space`,
        );
      }
    }

    await table.update(data);

    await redisClient.delete(RedisOption.RESTAURANT, restaurantId);

    return table;
  }

  public async deleteTable(id: number) {
    const table = await this.getOrError({ id });

    const activeReservations = await reservationService.count(
      this.reservationWhereBuilder(id),
    );

    if (activeReservations > 0) {
      throw new BadRequestError('Cannot delete table with active reservations');
    }

    await redisClient.delete(RedisOption.RESTAURANT, table.restaurantId);

    await table.destroy();
  }

  public async getAvailableTables(
    restaurantId: number,
    data: GetAvailableTablesDTO,
  ): Promise<Table[]> {
    const cached = await redisClient.getValue<Table[]>(
      RedisOption.TABLES,
      restaurantId,
    );

    if (cached !== null) {
      return cached;
    }

    const { partySize, reservationDateWithTime, durationMinutes } = data;

    const whereOptions: WhereOptions<Table> = {
      restaurantId,
      ...(partySize && {
        capacity: { [Op.gte]: partySize },
      }),
    };

    const tables = await this.getAll(whereOptions);

    const availableTables: Table[] = [];

    for (const table of tables) {
      const isAvailable = await this.checkTableAvailability(table.id, {
        reservationDateWithTime,
        durationMinutes,
      });

      if (isAvailable) {
        availableTables.push(table);
      }
    }

    await redisClient.setValue<Table[]>(
      RedisOption.RESTAURANT,
      restaurantId,
      availableTables,
    );

    return availableTables;
  }

  private async checkTableAvailability(
    tableId: number,
    data: CheckTableAvailabilityDTO,
  ): Promise<boolean> {
    const { reservationDateWithTime, durationMinutes } = data;

    const table = await this.getOrError({ id: tableId });
    const restaurant = await restaurantService.getOrError({
      id: table.restaurantId,
    });

    const reservationStart = new Date(reservationDateWithTime);
    const reservationEnd = addMinutes(reservationStart, durationMinutes);

    const reservationDay = getDay(reservationStart);
    if (!restaurant.daysOpen.includes(reservationDay)) return false;

    const [openHours, openMinutes] = restaurant.openingTime
      .split(':')
      .map(Number);
    const [closeHours, closeMinutes] = restaurant.closingTime
      .split(':')
      .map(Number);

    const openingDateTime = new Date(reservationStart);
    openingDateTime.setHours(openHours, openMinutes, 0, 0);

    const closingDateTime = new Date(reservationStart);
    closingDateTime.setHours(closeHours, closeMinutes, 0, 0);

    if (
      isBefore(reservationStart, openingDateTime) ||
      isAfter(reservationEnd, closingDateTime)
    ) {
      return false;
    }

    const overlappingReservations = await Reservation.findAll({
      where: {
        tableId,
        status: {
          [Op.in]: [
            ReservationStatusEnum.PENDING,
            ReservationStatusEnum.CONFIRMED,
          ],
        },
      },
    });

    for (const existing of overlappingReservations) {
      const existingStart = new Date(existing.reservationDateWithTime);
      const existingEnd = addMinutes(existingStart, existing.durationMinutes);

      if (
        (reservationStart >= existingStart && reservationStart < existingEnd) ||
        (reservationEnd > existingStart && reservationEnd <= existingEnd) ||
        (reservationStart <= existingStart && reservationEnd >= existingEnd)
      ) {
        return false;
      }
    }

    return true;
  }

  private reservationWhereBuilder(id: number) {
    const today = new Date();

    const reservationWhereOption: WhereOptions<Reservation> = {
      tableId: id,
      reservationDateWithTime: { [Op.gte]: today },
      status: {
        [Op.in]: [
          ReservationStatusEnum.PENDING,
          ReservationStatusEnum.CONFIRMED,
        ],
      },
    };

    return reservationWhereOption;
  }
}

export default new TableService();
