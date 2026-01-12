import { TableAttributeI } from '../../model-definitions';

export interface CreateTableDTO extends Pick<
  TableAttributeI,
  'restaurantId' | 'tableNumber' | 'capacity'
> {}

export interface UpdateTableDTO extends Partial<
  Pick<TableAttributeI, 'tableNumber' | 'capacity' | 'restaurantId'>
> {}

export interface DeleteTableDTO {
  id: number;
}

export interface GetTableDTO {
  id: number;
}

export interface GetTablesByRestaurantDTO {
  restaurantId: number;
}

export interface CheckTableAvailabilityDTO {
  reservationDateWithTime: Date;
  durationMinutes: number;
}

export interface GetAvailableTablesDTO {
  partySize: number;
  reservationDateWithTime: Date;
  durationMinutes: number;
}
