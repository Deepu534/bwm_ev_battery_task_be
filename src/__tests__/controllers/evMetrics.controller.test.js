jest.mock('../../services/evMetrics.service');

const evMetricsController = require('../../controllers/evMetrics.controller');
const evMetricsService = require('../../services/evMetrics.service');
const { AppError } = require('../../utils/errors');

describe('EvMetricsController', () => {
    let req, res, next;

    beforeEach(() => {
        req = {
            query: {},
            params: {},
            body: {}
        };
        res = {
            json: jest.fn(),
            status: jest.fn().mockReturnThis(),
            send: jest.fn()
        };
        next = jest.fn();
        jest.clearAllMocks();
    });

    describe('getAll', () => {
        test('should return paginated results', async () => {
            // Arrange
            req.query = {
                page: '1',
                limit: '50',
                sortField: 'brand',
                sortDirection: 'asc'
            };

            const mockResult = {
                data: [
                    { id: 1, Brand: 'BMW', Model: 'i4' },
                    { id: 2, Brand: 'Audi', Model: 'e-tron' }
                ],
                pagination: {
                    total: 2,
                    page: 1,
                    limit: 50,
                    totalPages: 1
                }
            };

            evMetricsService.getAll.mockResolvedValue(mockResult);

            // Act
            await evMetricsController.getAll(req, res, next);

            // Assert
            expect(evMetricsService.getAll).toHaveBeenCalledWith(
                {},
                null,
                { field: 'brand', direction: 'asc' },
                { limit: 50, offset: undefined, page: 1 }
            );
            expect(res.json).toHaveBeenCalledWith(mockResult);
            expect(next).not.toHaveBeenCalled();
        });

        test('should parse filters from query string', async () => {
            // Arrange
            req.query = {
                filters: '{"brand":{"operator":"contains","value":"BMW"}}'
            };

            const mockResult = { data: [], pagination: {} };
            evMetricsService.getAll.mockResolvedValue(mockResult);

            // Act
            await evMetricsController.getAll(req, res, next);

            // Assert
            expect(evMetricsService.getAll).toHaveBeenCalledWith(
                { brand: { operator: 'contains', value: 'BMW' } },
                null,
                {},
                { limit: undefined, offset: undefined, page: undefined }
            );
        });

        test('should handle search parameter', async () => {
            // Arrange
            req.query = { search: 'Tesla' };
            const mockResult = { data: [], pagination: {} };
            evMetricsService.getAll.mockResolvedValue(mockResult);

            // Act
            await evMetricsController.getAll(req, res, next);

            // Assert
            expect(evMetricsService.getAll).toHaveBeenCalledWith(
                {},
                'Tesla',
                {},
                { limit: undefined, offset: undefined, page: undefined }
            );
        });

        test('should call next with error on failure', async () => {
            // Arrange
            const error = new Error('Database error');
            evMetricsService.getAll.mockRejectedValue(error);

            // Act
            await evMetricsController.getAll(req, res, next);

            // Assert
            expect(next).toHaveBeenCalledWith(error);
            expect(res.json).not.toHaveBeenCalled();
        });
    });

    describe('getById', () => {
        test('should return single record', async () => {
            // Arrange
            req.params.id = '1';
            const mockRecord = { id: 1, Brand: 'BMW', Model: 'i4' };
            evMetricsService.getById.mockResolvedValue(mockRecord);

            // Act
            await evMetricsController.getById(req, res, next);

            // Assert
            expect(evMetricsService.getById).toHaveBeenCalledWith('1');
            expect(res.json).toHaveBeenCalledWith(mockRecord);
            expect(next).not.toHaveBeenCalled();
        });

        test('should throw 404 when record not found', async () => {
            // Arrange
            req.params.id = '999';
            evMetricsService.getById.mockResolvedValue(null);

            // Act
            await evMetricsController.getById(req, res, next);

            // Assert
            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: 'EV metric not found',
                    statusCode: 404
                })
            );
        });
    });

    describe('delete', () => {
        test('should delete record and return 204', async () => {
            // Arrange
            req.params.id = '1';
            const mockRecord = { id: 1, Brand: 'BMW', Model: 'i4' };
            evMetricsService.delete.mockResolvedValue(mockRecord);

            // Act
            await evMetricsController.delete(req, res, next);

            // Assert
            expect(evMetricsService.delete).toHaveBeenCalledWith('1');
            expect(res.status).toHaveBeenCalledWith(204);
            expect(res.send).toHaveBeenCalled();
            expect(next).not.toHaveBeenCalled();
        });

        test('should throw 404 when record not found', async () => {
            // Arrange
            req.params.id = '999';
            evMetricsService.delete.mockResolvedValue(null);

            // Act
            await evMetricsController.delete(req, res, next);

            // Assert
            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: 'EV metric not found',
                    statusCode: 404
                })
            );
        });
    });
});

