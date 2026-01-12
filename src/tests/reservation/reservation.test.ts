import request from 'supertest';
import express from 'express';
import reservation from '../../routes/v1/reservation';
import { reservationService } from '../../services';

// Mock the reservation service
jest.mock('../../services', () => ({
  reservationService: {
    createReservation: jest.fn(),
  },
}));

describe('Reservation Routes', () => {
  let app: express.Application;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/reservations', reservation);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST / - Create Reservation', () => {
    it('should create a reservation with valid data', async () => {
      const validReservation = {
        restaurantId: 1,
        tableId: 1,
        reservationDateWithTime: '2026-01-22T12:00:00.000Z',
        customerEmail: 'seth@gmail.com',
        customerName: 'seth',
        partySize: 5,
        durationMinutes: 120,
      };

      const mockReservationResponse = {
        id: 1,
        ...validReservation,
      };

      (reservationService.createReservation as jest.Mock).mockResolvedValue(
        mockReservationResponse,
      );

      const response = await request(app)
        .post('/reservations/')
        .send(validReservation);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('data');
    });
  });
});
