import { WaitlistStatusEnum } from '../../../enums';

export interface WaitlistAttributeI {
  id: number;
  restaurantId: number;
  customerName: string;
  customerEmail: string;
  partySize: number;
  requestedDateWithTime: Date;
  status: WaitlistStatusEnum;
}
