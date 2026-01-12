import { logger } from '../../config';
import { Reservation, Waitlist } from '../../db/models';
import { ReservationStatusEnum } from '../../enums';
import { restaurantService } from '../restaurnt';

class MockNotificationService {
  public async handleWaitlistApplicantNotification(applicants: Waitlist[]) {
    const restaurant = await restaurantService.get({
      id: applicants[0].restaurantId,
    });

    for (const applicant of applicants) {
      const { customerName } = applicant;
      logger.info(
        `Dear ${customerName}, a reservation just opened up at ${restaurant.name}, there are also ${applicants.length} applicants. You are advised to make a reservation fast so you don't miss out.`,
      );
    }
  }

  public async handleReservation(
    type: ReservationStatusEnum,
    reservation: Reservation,
  ) {
    const { customerName } = reservation;

    logger.info(`Dear ${customerName}, you reservation was ${type}`);
  }
}

export default new MockNotificationService();
