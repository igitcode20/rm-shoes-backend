const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { suscribir, vapidPublicKey } = require('../controllers/pushController');

router.get('/vapid-key', vapidPublicKey);
router.post('/suscribir', protect, suscribir);

module.exports = router;