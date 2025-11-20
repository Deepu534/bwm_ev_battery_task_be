class HealthController {
  async checkHealth(req, res) {
    res.json({
      status: 'ok',
      message: 'Server is running',
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = new HealthController();

