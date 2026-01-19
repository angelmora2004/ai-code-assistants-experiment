const express = require('express');
const router = express.Router();
const queueController = require('../controllers/queueController');
const { authenticate } = require('../middleware/auth');

router.post('/enter', authenticate, queueController.enterQueue);
router.get('/:queueId', authenticate, queueController.getQueueStatus);

module.exports = router;