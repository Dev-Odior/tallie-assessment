import { logger } from '../../config';
import { Reservation } from '../../db/models';
import { mockNotificationService, waitlistService } from '../../services';
import { pubsub } from '../../utils/pubsub.util';

export class WaitlistListener {
  static register() {
    pubsub.on('reservation.cancel', async (reservation: Reservation) => {
      try {
        const applicants = await waitlistService.waitingForSpot(reservation);

        await mockNotificationService.handleWaitlistApplicantNotification(
          applicants,
        );

        logger.info(`[WaitList] check and alert done.`);
      } catch (err) {
        logger.error(
          err,
          `[WaitList] Failed to check and alert waiting customers.`,
        );
      }
    });
  }
}
