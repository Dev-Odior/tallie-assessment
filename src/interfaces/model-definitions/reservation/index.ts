import { ReservationStatusEnum } from '../../../enums';

export interface ReservationAttributeI {
  id: number;
  restaurantId: number;
  tableId: number;
  customerName: string;
  customerEmail: string;
  partySize: number;
  reservationDateWithTime: Date;
  durationMinutes: number;
  status: ReservationStatusEnum;
}
