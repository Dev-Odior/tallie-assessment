import BaseService from '../base.service';
import { Restaurant, Table, Reservation } from '../../db/models';
import {
  CreateRestaurantDTO,
  UpdateRestaurantDTO,
} from '../../interfaces/dtos/restaurant';
import { Op, WhereOptions } from 'sequelize';
import { BadRequestError, ConflictError } from '../../errors';
import { reservationService } from '../reservation';
import { ReservationStatusEnum } from '../../enums';
import helperUtil from '../../utils/helper.util';
import { tableService } from '../table';
import { RedisOption } from '../../interfaces';
import redisClient from '../../client/redis.client';

class RestaurantService extends BaseService<Restaurant> {
  constructor() {
    super(Restaurant, 'Restaurant');
  }

  public async createRestaurant(
    data: CreateRestaurantDTO,
  ): Promise<Restaurant> {
    const { name } = data;

    const isExiting = await this.get({ name });

    if (isExiting) {
      throw new ConflictError('A Restaurant with this name already exist.');
    }

    const restaurant = await this.defaultModel.create(data);

    return restaurant;
  }

  public async updateRestaurant(
    id: number,
    data: UpdateRestaurantDTO,
  ): Promise<Restaurant> {
    const restaurant = await this.getOrError({ id });

    //Note: Validate opening and closing times
    if (data.openingTime || data.closingTime) {
      const openingTimeStr = data.openingTime || restaurant.openingTime;
      const closingTimeStr = data.closingTime || restaurant.closingTime;

      const openingSeconds = helperUtil.timeToSeconds(openingTimeStr);
      const closingSeconds = helperUtil.timeToSeconds(closingTimeStr);

      if (closingSeconds <= openingSeconds) {
        throw new BadRequestError('Closing time must be after opening time');
      }
    }

    //Note: Validate totalTables reduction
    if (
      data.totalTables !== undefined &&
      data.totalTables < restaurant.totalTables
    ) {
      const currentTableCount = await Table.count({
        where: { restaurantId: id },
      });

      if (data.totalTables < currentTableCount) {
        throw new BadRequestError(
          `Cannot reduce total tables to ${data.totalTables}. Current table count is ${currentTableCount}`,
        );
      }
    }

    await restaurant.update({
      ...data,
      daysOpen: data.daysOpen ?? restaurant.daysOpen,
    });

    return restaurant;
  }

  public async getRestaurantWithTables(id: number) {
    const cached = await redisClient.getValue<any>(RedisOption.RESTAURANT, id);

    if (cached !== null) {
      console.log(cached, 'This is from redis');
      return cached;
    }

    const restaurant = await this.defaultModel.findOne({
      where: { id },
    });

    if (!restaurant) {
      await redisClient.setValue(RedisOption.RESTAURANT, id, null, 300);
      return {};
    }

    const tables = await tableService.getAll({ restaurantId: restaurant.id }, [
      {
        model: Reservation,
        as: 'reservations',
        attributes: ['status'],
        required: false,
        where: {
          status: {
            [Op.in]: [
              ReservationStatusEnum.CONFIRMED,
              ReservationStatusEnum.PENDING,
            ],
          },
        },
      },
    ]);

    const freeTables = tables.filter(
      (table) => !table.reservations || table.reservations.length === 0,
    );

    const data = { ...restaurant.toJSON(), freeTables };

    await redisClient.setValue(RedisOption.RESTAURANT, id, data);

    return data;
  }

  public async deleteRestaurant(id: number): Promise<boolean> {
    const restaurant = await this.getOrError({ id });

    const whereOption: WhereOptions<Reservation> = {
      restaurantId: id,
      status: {
        [Op.in]: [
          ReservationStatusEnum.PENDING,
          ReservationStatusEnum.CONFIRMED,
        ],
      },
      reservationDateWithTime: { [Op.gte]: new Date() },
    };

    const activeReservations = await reservationService.count(whereOption);

    if (activeReservations > 0) {
      throw new BadRequestError(
        'Cannot delete restaurant with active reservations',
      );
    }

    await restaurant.destroy();

    await redisClient.delete(RedisOption.RESTAURANT, id);

    return true;
  }

  public async isOperatingHours(
    restaurantId: number,
    dateTime: Date,
  ): Promise<boolean> {
    const restaurant = await this.getOrError({ id: restaurantId });

    //Note: if i don't use UTC,  it lags be an hour //
    const checkTimeInMinutes =
      dateTime.getUTCHours() * 60 + dateTime.getUTCMinutes();

    const openingTimeInMinutes = helperUtil.timeToMinutes(
      restaurant.openingTime,
    );

    const closingTimeInMinutes = helperUtil.timeToMinutes(
      restaurant.closingTime,
    );

    return (
      checkTimeInMinutes >= openingTimeInMinutes &&
      checkTimeInMinutes < closingTimeInMinutes &&
      this.isOperationDays(dateTime, restaurant)
    );
  }

  private async isOperationDays(
    dateTime: Date,
    restaurant: Restaurant,
  ): Promise<boolean> {
    const dayOfWeek = dateTime.getUTCDay();
    return restaurant.daysOpen.includes(dayOfWeek);
  }
}

export default new RestaurantService();
