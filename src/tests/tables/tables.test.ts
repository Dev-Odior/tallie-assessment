import request from 'supertest';
import express from 'express';
import table from '../../routes/v1/table';
import { tableService } from '../../services';

jest.mock('../../services', () => ({
  tableService: {
    createTable: jest.fn(),
    getAllPaginated: jest.fn(),
    getAvailableTables: jest.fn(),
  },
}));

describe('Table Routes', () => {
  let app: express.Application;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/tables', table);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST / - Create Table', () => {
    it('should create a table with valid data', async () => {
      const validTable = {
        restaurantId: 1,
        capacity: 7,
      };

      const mockTableResponse = {
        id: 1,
        ...validTable,
      };

      (tableService.createTable as jest.Mock).mockResolvedValue(
        mockTableResponse,
      );

      const response = await request(app).post('/tables/').send(validTable);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('data');
      expect(tableService.createTable).toHaveBeenCalledWith(validTable);
    });
  });

  describe('GET /restaurant/:restaurantId - Get Tables By Restaurant', () => {
    it('should return tables for a specific restaurant', async () => {
      const restaurantId = 1;
      const mockTablesResponse = [
        {
          id: 1,
          restaurantId: 1,
          tableNumber: 1,
          capacity: 10,
          createdAt: '2026-01-10T16:43:08.973Z',
          updatedAt: '2026-01-10T16:53:44.996Z',
        },
        {
          id: 3,
          restaurantId: 1,
          tableNumber: 2,
          capacity: 4,
          createdAt: '2026-01-11T07:27:10.457Z',
          updatedAt: '2026-01-11T07:27:10.457Z',
        },
      ];

      (tableService.getAllPaginated as jest.Mock).mockResolvedValue(
        mockTablesResponse,
      );

      const response = await request(app).get(
        `/tables/restaurant/${restaurantId}`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(tableService.getAllPaginated).toHaveBeenCalled();
    });
  });
});
