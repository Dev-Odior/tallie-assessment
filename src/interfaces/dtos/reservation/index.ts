import { ReservationAttributeI } from '../../model-definitions';

export interface CreateReservationDTO extends Pick<
  ReservationAttributeI,
  | 'restaurantId'
  | 'tableId'
  | 'customerName'
  | 'customerEmail'
  | 'partySize'
  | 'reservationDateWithTime'
  | 'durationMinutes'
> {}

export interface UpdateReservationDTO extends Partial<
  Pick<
    ReservationAttributeI,
    | 'tableId'
    | 'customerName'
    | 'customerEmail'
    | 'partySize'
    | 'reservationDateWithTime'
    | 'durationMinutes'
    | 'status'
  >
> {}

export interface DeleteReservationDTO {
  id: number;
}

export interface CancelReservationDTO {
  id: number;
}

export interface ConfirmReservationDTO {
  id: number;
}

export interface CompleteReservationDTO {
  id: number;
}

export interface GetReservationDTO {
  id: number;
}

export interface GetReservationsByRestaurantDTO {
  restaurantId: number;
  date?: Date;
  status?: 'pending' | 'confirmed' | 'completed' | 'cancelled';
}

export interface GetReservationsByDateDTO {
  restaurantId: number;
  startDate: Date;
  endDate: Date;
}

export interface GetReservationsByCustomerDTO {
  customerName: string;
  customerEmail: string;
  restaurantId: number;
}

export interface GetAvailableTimeSlotsDTO {
  restaurantId: number;
  partySize: number;
  date: Date;
  durationMinutes?: number;
}

export interface CheckReservationConflictDTO {
  tableId: number;
  restaurantId?: number;
  reservationDateWithTime: Date;
  durationMinutes: number;
  excludeReservationId?: number; 
}
