const { Prisma } = require('@prisma/client');

jest.mock('../../config/database', () => ({
    prisma: {
        evMetrics: {
            count: jest.fn(),
            findMany: jest.fn(),
            findUnique: jest.fn(),
            delete: jest.fn(),
        }
    }
}));

const evMetricsService = require('../../services/evMetrics.service');
const { prisma } = require('../../config/database');

describe('EvMetricsService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('_buildWhereClause', () => {
        test('should build where clause with search term', () => {
            // Arrange
            const filters = {};
            const search = 'BMW';

            // Act
            const result = evMetricsService._buildWhereClause(filters, search);

            // Assert
            expect(result).toHaveProperty('OR');
            expect(result.OR).toHaveLength(6);
            expect(result.OR[0]).toEqual({ Brand: { contains: 'BMW' } });
        });

        test('should build where clause with filter containing operator', () => {
            // Arrange
            const filters = {
                brand: { operator: 'contains', value: 'Audi' }
            };
            const search = null;

            // Act
            const result = evMetricsService._buildWhereClause(filters, search);

            // Assert
            expect(result).toHaveProperty('Brand');
            expect(result.Brand).toEqual({ contains: 'Audi' });
        });

        test('should build where clause with multiple filters using AND', () => {
            // Arrange
            const filters = {
                brand: { operator: 'contains', value: 'BMW' },
                range: { operator: 'greaterthan', value: 400 }
            };
            const search = null;

            // Act
            const result = evMetricsService._buildWhereClause(filters, search);

            // Assert
            expect(result).toHaveProperty('AND');
            expect(result.AND).toHaveLength(2);
        });
    });

    describe('_buildFieldFilter', () => {
        test('should build contains filter for string fields', () => {
            // Arrange
            const field = 'Brand';
            const filter = { operator: 'contains', value: 'Tesla' };

            // Act
            const result = evMetricsService._buildFieldFilter(field, filter);

            // Assert
            expect(result).toEqual({ Brand: { contains: 'Tesla' } });
        });

        test('should build doesnotcontain filter for string fields', () => {
            // Arrange
            const field = 'Model';
            const filter = { operator: 'doesnotcontain', value: 'X5' };

            // Act
            const result = evMetricsService._buildFieldFilter(field, filter);

            // Assert
            expect(result).toEqual({ Model: { not: { contains: 'X5' } } });
        });

        test('should build equals filter for number fields', () => {
            // Arrange
            const field = 'Range_Km';
            const filter = { operator: 'equals', value: '500' };

            // Act
            const result = evMetricsService._buildFieldFilter(field, filter);

            // Assert
            expect(result).toEqual({ Range_Km: 500 });
        });

        test('should build doesnotequal filter for string fields', () => {
            // Arrange
            const field = 'Brand';
            const filter = { operator: 'doesnotequal', value: 'Toyota' };

            // Act
            const result = evMetricsService._buildFieldFilter(field, filter);

            // Assert
            expect(result).toEqual({ Brand: { not: 'Toyota' } });
        });

        test('should build greaterthan filter for number fields', () => {
            // Arrange
            const field = 'Range_Km';
            const filter = { operator: 'greaterthan', value: '400' };

            // Act
            const result = evMetricsService._buildFieldFilter(field, filter);

            // Assert
            expect(result).toEqual({ Range_Km: { gt: 400 } });
        });
    });

    describe('getAll', () => {
        test('should return paginated results with filters', async () => {
            // Arrange
            const filters = { brand: { operator: 'contains', value: 'BMW' } };
            const search = null;
            const sorting = { field: 'model', direction: 'asc' };
            const pagination = { page: 1, limit: 50 };

            const mockData = [
                { id: 1, Brand: 'BMW', Model: 'i4' },
                { id: 2, Brand: 'BMW', Model: 'iX' }
            ];

            prisma.evMetrics.count.mockResolvedValue(2);
            prisma.evMetrics.findMany.mockResolvedValue(mockData);

            // Act
            const result = await evMetricsService.getAll(filters, search, sorting, pagination);

            // Assert
            expect(result.data).toEqual(mockData);
            expect(result.pagination.total).toBe(2);
            expect(result.pagination.page).toBe(1);
            expect(prisma.evMetrics.count).toHaveBeenCalledTimes(1);
            expect(prisma.evMetrics.findMany).toHaveBeenCalledTimes(1);
        });
    });

    describe('getById', () => {
        test('should return single record by id', async () => {
            // Arrange
            const mockRecord = { id: 1, Brand: 'BMW', Model: 'i4' };
            prisma.evMetrics.findUnique.mockResolvedValue(mockRecord);

            // Act
            const result = await evMetricsService.getById(1);

            // Assert
            expect(result).toEqual(mockRecord);
            expect(prisma.evMetrics.findUnique).toHaveBeenCalledWith({
                where: { id: 1 }
            });
        });
    });

    describe('delete', () => {
        test('should delete record and return it', async () => {
            // Arrange
            const mockRecord = { id: 1, Brand: 'BMW', Model: 'i4' };
            prisma.evMetrics.delete.mockResolvedValue(mockRecord);

            // Act
            const result = await evMetricsService.delete(1);

            // Assert
            expect(result).toEqual(mockRecord);
            expect(prisma.evMetrics.delete).toHaveBeenCalledWith({
                where: { id: 1 }
            });
        });

        test('should return null when record not found', async () => {
            // Arrange
            prisma.evMetrics.delete.mockRejectedValue({ code: 'P2025' });

            // Act
            const result = await evMetricsService.delete(999);

            // Assert
            expect(result).toBeNull();
        });
    });
});

