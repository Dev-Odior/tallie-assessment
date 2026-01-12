import { RestaurantAttributeI } from '../../model-definitions';

export interface CreateRestaurantDTO extends Pick<
  RestaurantAttributeI,
  'name' | 'openingTime' | 'closingTime' | 'totalTables' | 'daysOpen'
> {}

export interface UpdateRestaurantDTO extends Partial<
  Pick<
    RestaurantAttributeI,
    'name' | 'openingTime' | 'closingTime' | 'totalTables' | 'daysOpen'
  >
> {}

export interface DeleteRestaurantDTO {
  id: number;
}

export interface GetRestaurantDTO {
  id: number;
}
