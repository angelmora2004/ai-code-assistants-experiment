const express = require('express');
const router = express.Router();
const holdController = require('../controllers/holdController');
const { authenticate } = require('../middleware/auth');
const { holdLimiter } = require('../middleware/rateLimiter');

router.post('/', authenticate, holdLimiter, holdController.createHold);
router.get('/:holdId', authenticate, holdController.getHold);
router.delete('/:holdId', authenticate, holdController.releaseHold);

module.exports = router;