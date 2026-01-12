import { WaitlistAttributeI } from '../../model-definitions';

export interface CreateWaitlistDTO extends Pick<
  WaitlistAttributeI,
  | 'restaurantId'
  | 'customerName'
  | 'customerEmail'
  | 'partySize'
  | 'requestedDateWithTime'
> {}

export interface UpdateWaitlistDTO extends Partial<
  Pick<
    WaitlistAttributeI,
    | 'customerEmail'
    | 'customerName'
    | 'partySize'
    | 'requestedDateWithTime'
    | 'status'
  >
> {}

export interface DeleteWaitlistDTO {
  id: number;
}

export interface GetWaitlistDTO {
  id: number;
}

export interface GetWaitlistsByRestaurantDTO {
  restaurantId: number;
  status?: 'waiting' | 'notified' | 'converted' | 'expired';
  date?: Date;
}

export interface NotifyWaitlistCustomerDTO {
  id: number;
}

export interface ConvertWaitlistToReservationDTO {
  id: number;
  tableId: number;
  requestedDateWithTime: Date;
  durationMinutes: number;
}

export interface ExpireWaitlistDTO {
  id: number;
}

export interface GetWaitlistByCustomerDTO {
  customerEmail: string;
  restaurantId?: number;
}
