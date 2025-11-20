const evMetricsService = require('../services/evMetrics.service');
const { AppError } = require('../utils/errors');

class EvMetricsController {
  async getAll(req, res, next) {
    try {
      const search = req.query.search || null;
      let filters = {};

      if (req.query.filters) {
        try {
          filters = typeof req.query.filters === 'string'
            ? JSON.parse(req.query.filters)
            : req.query.filters;
        } catch (e) {
          console.warn('Invalid filters JSON:', e.message);
        }
      }

      const sorting = {};
      if (req.query.sortField) {
        sorting.field = req.query.sortField;
        sorting.direction = req.query.sortDirection || 'asc';
      }

      const pagination = {
        limit: req.query.limit ? parseInt(req.query.limit) : undefined,
        offset: req.query.offset ? parseInt(req.query.offset) : undefined,
        page: req.query.page ? parseInt(req.query.page) : undefined
      };

      const result = await evMetricsService.getAll(filters, search, sorting, pagination);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const evMetric = await evMetricsService.getById(id);

      if (!evMetric) {
        throw new AppError('EV metric not found', 404);
      }

      res.json(evMetric);
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const { id } = req.params;
      const evMetric = await evMetricsService.delete(id);

      if (!evMetric) {
        throw new AppError('EV metric not found', 404);
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new EvMetricsController();

