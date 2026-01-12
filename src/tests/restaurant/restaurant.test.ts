import request from 'supertest';
import express from 'express';
import restaurant from '../../routes/v1/restaurant';
import { restaurantService } from '../../services';

// Mock the restaurant service
jest.mock('../../services', () => ({
  restaurantService: {
    createRestaurant: jest.fn(),
    getAllPaginated: jest.fn(),
    getOrError: jest.fn(),
  },
}));

describe('Restaurant Routes', () => {
  let app: express.Application;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/restaurants', restaurant);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST / - Create Restaurant', () => {
    it('should create a restaurant with valid data', async () => {
      const validRestaurant = {
        name: 'Evening Grill',
        openingTime: '10:00',
        closingTime: '23:00',
        totalTables: 30,
        daysOpen: [0, 1, 2, 3, 4, 5, 6],
      };

      const mockRestaurantResponse = {
        id: 1,
        ...validRestaurant,
      };

      (restaurantService.createRestaurant as jest.Mock).mockResolvedValue(
        mockRestaurantResponse,
      );

      const response = await request(app)
        .post('/restaurants/')
        .send(validRestaurant);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('data');
      expect(restaurantService.createRestaurant).toHaveBeenCalledWith(
        validRestaurant,
      );
    });
  });

  describe('GET /:id - Get Restaurant By ID', () => {
    it('should return a specific restaurant by ID', async () => {
      const restaurantId = 1;
      const mockRestaurantResponse = {
        id: 1,
        name: 'Evening Grill',
        openingTime: '12:00:00',
        closingTime: '23:00:00',
        totalTables: 30,
        daysOpen: [0, 1, 2, 3, 4],
        createdAt: '2026-01-10T15:39:22.229Z',
        updatedAt: '2026-01-10T15:51:02.499Z',
      };

      (restaurantService.getOrError as jest.Mock).mockResolvedValue(
        mockRestaurantResponse,
      );

      const response = await request(app).get(`/restaurants/${restaurantId}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data.id).toBe(restaurantId);
      expect(restaurantService.getOrError).toHaveBeenCalled();
    });
  });
});
