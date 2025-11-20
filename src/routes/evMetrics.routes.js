const express = require('express');
const router = express.Router();
const evMetricsController = require('../controllers/evMetrics.controller');

router.get('/', evMetricsController.getAll);
router.get('/:id', evMetricsController.getById);
router.delete('/:id', evMetricsController.delete);

module.exports = router;

